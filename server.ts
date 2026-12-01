import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_RISK_CONFIG, generateSignal } from './src/lib/analysis/engine';
import { validateCandles } from './src/lib/indicators';
import { getDemoCandles } from './src/lib/market-data/demoDataset';
import {
  findInstrument,
  getTimeframeMeta,
  isValidTimeframe,
} from './src/lib/market-data/instruments';
import type {
  AIExplanation,
  Candle,
  DataMode,
  MarketDataResponse,
  RiskConfig,
  Timeframe,
  TradingSignal,
} from './src/types/trading';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Simple sliding-window rate limiter for /api routes (120 req/min per IP)
const rateBuckets = new Map<string, number[]>();
function rateLimitMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 120;

  const timestamps = (rateBuckets.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    res.status(429).json({
      error: 'RATE_LIMITED',
      message: 'Terlalu banyak permintaan API. Coba kembali dalam beberapa detik.',
    });
    return;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  next();
}

async function fetchTwelveDataCandles(
  providerSymbol: string,
  timeframe: Timeframe,
  apiKey: string
): Promise<Candle[]> {
  const tfMeta = getTimeframeMeta(timeframe);
  const url = new URL('https://api.twelvedata.com/time_series');
  url.searchParams.set('symbol', providerSymbol);
  url.searchParams.set('interval', tfMeta.providerInterval);
  url.searchParams.set('outputsize', '260');
  url.searchParams.set('timezone', 'UTC');
  url.searchParams.set('apikey', apiKey);

  const response = await fetch(url.toString(), {
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Provider market mengembalikan HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    status?: string;
    message?: string;
    values?: Array<{
      datetime: string;
      open: string;
      high: string;
      low: string;
      close: string;
      volume?: string;
    }>;
  };

  if (payload.status === 'error' || !Array.isArray(payload.values)) {
    throw new Error(payload.message || 'Respon provider market tidak valid.');
  }

  // Twelve Data returns newest-first; sort chronologically ascending
  const parsed: Candle[] = payload.values
    .map((row) => {
      const iso = row.datetime.includes('T')
        ? `${row.datetime}Z`
        : `${row.datetime.replace(' ', 'T')}Z`;
      const ms = Date.parse(iso);
      const time = Math.floor(ms / 1000);
      const open = Number(row.open);
      const high = Number(row.high);
      const low = Number(row.low);
      const close = Number(row.close);
      const volume = row.volume !== undefined ? Number(row.volume) : 0;

      return {
        time,
        open,
        high: Math.max(high, open, close),
        low: Math.min(low, open, close),
        close,
        volume: Number.isFinite(volume) && volume >= 0 ? volume : 0,
      };
    })
    .filter(
      (c) =>
        Number.isFinite(c.time) &&
        Number.isFinite(c.open) &&
        Number.isFinite(c.high) &&
        Number.isFinite(c.low) &&
        Number.isFinite(c.close)
    )
    .sort((a, b) => a.time - b.time);

  // Deduplicate identical timestamps if any
  const deduped: Candle[] = [];
  for (const c of parsed) {
    if (deduped.length === 0 || c.time > deduped[deduped.length - 1].time) {
      deduped.push(c);
    }
  }

  const validation = validateCandles(deduped);
  if (!validation.valid) {
    throw new Error(`Data provider gagal validasi: ${validation.errors[0]}`);
  }

  return deduped;
}

function buildMarketResponse(
  symbol: string,
  timeframe: Timeframe,
  mode: DataMode,
  candles: Candle[],
  provider: string,
  isSimulated: boolean
): MarketDataResponse {
  const instrument = findInstrument(symbol)!;
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2] ?? last;
  const change = Number((last.close - prev.close).toFixed(instrument.decimals));
  const changePercent =
    prev.close !== 0 ? Number((((last.close - prev.close) / prev.close) * 100).toFixed(2)) : 0;

  return {
    instrument,
    timeframe,
    mode,
    provider,
    status: isSimulated ? 'SIMULATED' : 'CONNECTED',
    lastUpdated: new Date().toISOString(),
    candles,
    currentPrice: last.close,
    previousClose: prev.close,
    change,
    changePercent,
    isSimulated,
    disclaimer: isSimulated
      ? 'SIMULATED DATA: Dataset historis statis untuk simulasi & pengujian analisis teknikal.'
      : 'LIVE EXTERNAL DATA: Feed referensi Twelve Data API. Harga eksternal dapat berbeda dengan kuotasi CFD Stockity.',
  };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', rateLimitMiddleware);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/market/status', (_req, res) => {
    const marketKey = (process.env.TWELVE_DATA_API_KEY || '').trim();
    const openAiKey = (process.env.OPENAI_API_KEY || '').trim();
    const openAiModel = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();

    res.json({
      marketProviderConfigured: marketKey.length > 0,
      marketProviderName: 'Twelve Data REST API',
      openAiConfigured: openAiKey.length > 0,
      openAiModel,
    });
  });

  app.get('/api/market/candles', async (req, res) => {
    const symbol = typeof req.query.symbol === 'string' ? req.query.symbol.trim() : 'EUR/USD';
    const timeframeRaw =
      typeof req.query.timeframe === 'string' ? req.query.timeframe.trim() : '1h';
    const modeRaw = typeof req.query.mode === 'string' ? req.query.mode.trim().toUpperCase() : 'DEMO';

    const instrument = findInstrument(symbol);
    if (!instrument) {
      res.status(400).json({
        error: 'INVALID_SYMBOL',
        message: `Instrumen "${symbol}" tidak terdaftar dalam katalog CFD.`,
      });
      return;
    }

    if (!isValidTimeframe(timeframeRaw)) {
      res.status(400).json({
        error: 'INVALID_TIMEFRAME',
        message: `Timeframe "${timeframeRaw}" tidak valid. Gunakan: 1m, 5m, 15m, 30m, 1h, 4h, 1d.`,
      });
      return;
    }

    const mode: DataMode = modeRaw === 'LIVE' ? 'LIVE' : 'DEMO';

    if (mode === 'DEMO') {
      const candles = getDemoCandles(instrument.symbol, timeframeRaw, 260);
      res.json(
        buildMarketResponse(
          instrument.symbol,
          timeframeRaw,
          'DEMO',
          candles,
          'Static Historical Demo Dataset',
          true
        )
      );
      return;
    }

    const apiKey = (process.env.TWELVE_DATA_API_KEY || '').trim();
    if (!apiKey) {
      res.status(400).json({
        error: 'LIVE_MODE_NOT_CONFIGURED',
        message:
          'LIVE MODE belum dikonfigurasi. Tambahkan TWELVE_DATA_API_KEY di environment server (.env) sebelum mengaktifkan Live Data.',
      });
      return;
    }

    try {
      const candles = await fetchTwelveDataCandles(instrument.providerSymbol, timeframeRaw, apiKey);
      res.json(
        buildMarketResponse(
          instrument.symbol,
          timeframeRaw,
          'LIVE',
          candles,
          'Twelve Data REST API',
          false
        )
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal mengambil data dari provider market.';
      res.status(502).json({
        error: 'PROVIDER_ERROR',
        message: `Koneksi LIVE MODE gagal: ${message}`,
      });
    }
  });

  app.post('/api/analysis/signal', (req, res) => {
    const body = req.body as {
      symbol?: unknown;
      timeframe?: unknown;
      mode?: unknown;
      riskConfig?: Partial<RiskConfig>;
    };

    const symbol = typeof body?.symbol === 'string' ? body.symbol.trim() : '';
    const timeframeRaw = typeof body?.timeframe === 'string' ? body.timeframe.trim() : '';
    const mode: DataMode = body?.mode === 'LIVE' ? 'LIVE' : 'DEMO';

    if (!findInstrument(symbol) || !isValidTimeframe(timeframeRaw)) {
      res.status(400).json({
        error: 'INVALID_INPUT',
        message: 'Parameter symbol atau timeframe tidak valid.',
      });
      return;
    }

    const riskConfig: RiskConfig = {
      accountBalance: Math.max(
        10,
        Math.min(10_000_000, Number(body?.riskConfig?.accountBalance) || DEFAULT_RISK_CONFIG.accountBalance)
      ),
      riskPercent: Math.max(
        0.1,
        Math.min(10, Number(body?.riskConfig?.riskPercent) || DEFAULT_RISK_CONFIG.riskPercent)
      ),
      atrSlMultiplier: Math.max(
        0.8,
        Math.min(3.5, Number(body?.riskConfig?.atrSlMultiplier) || DEFAULT_RISK_CONFIG.atrSlMultiplier)
      ),
      minRiskReward: Math.max(
        1.1,
        Math.min(4.0, Number(body?.riskConfig?.minRiskReward) || DEFAULT_RISK_CONFIG.minRiskReward)
      ),
    };

    const candles = getDemoCandles(symbol, timeframeRaw, 260);
    const signal = generateSignal(candles, symbol, timeframeRaw, mode, mode === 'DEMO', riskConfig);
    res.json({ signal });
  });

  app.post('/api/analysis/ai', async (req, res) => {
    const body = req.body as { signal?: TradingSignal };
    const signal = body?.signal;

    if (!signal || typeof signal.symbol !== 'string' || typeof signal.signal !== 'string') {
      res.status(400).json({
        configured: false,
        status: 'ERROR',
        marketCondition: '',
        signalRationale: '',
        indicatorSummary: '',
        riskNotes: '',
        bullishScenario: '',
        bearishScenario: '',
        generatedAt: new Date().toISOString(),
        error: 'Payload hasil analisis teknikal tidak valid.',
      } satisfies AIExplanation);
      return;
    }

    const openAiKey = (process.env.OPENAI_API_KEY || '').trim();
    const openAiModel = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();

    if (!openAiKey) {
      res.status(200).json({
        configured: false,
        status: 'NOT_CONFIGURED',
        marketCondition:
          'OpenAI API belum dikonfigurasi pada server (OPENAI_API_KEY kosong). Mesin analisis teknikal deterministik tetap berjalan penuh.',
        signalRationale: signal.reasons.join(' '),
        indicatorSummary: `Tren ${signal.trend.direction} (${signal.trend.strength}), RSI(14) ${signal.indicators.rsi14?.toFixed(1) ?? '-'}, pola candle: ${signal.candleConfirmation.pattern}.`,
        riskNotes:
          'Selalu patuhi batas Stop Loss dan risiko per transaksi sesuai profil modal Anda. Aplikasi ini adalah asisten analisis, bukan eksekutor order.',
        bullishScenario:
          signal.supportResistance.nearestResistance !== null
            ? `Skenario bullish terkonfirmasi jika harga menembus dan bertahan di atas resistance ${signal.supportResistance.nearestResistance}.`
            : 'Pantau kelanjutan struktur higher low di atas EMA 20 dan EMA 50.',
        bearishScenario:
          signal.supportResistance.nearestSupport !== null
            ? `Skenario bearish terkonfirmasi jika harga gagal bertahan dan menembus support ${signal.supportResistance.nearestSupport}.`
            : 'Waspadai pembalikan apabila harga menembus ke bawah EMA 50 disertai pelemahan MACD.',
        generatedAt: new Date().toISOString(),
      } satisfies AIExplanation);
      return;
    }

    try {
      const promptPayload = {
        symbol: signal.symbol,
        timeframe: signal.timeframe,
        decision: signal.signal,
        confidenceScore: signal.confidenceScore,
        entryPrice: signal.entryPrice,
        stopLoss: signal.stopLoss,
        takeProfit1: signal.takeProfit1,
        takeProfit2: signal.takeProfit2,
        riskReward1: signal.riskReward1,
        trend: signal.trend,
        indicators: signal.indicators,
        supportResistance: signal.supportResistance,
        candleConfirmation: signal.candleConfirmation,
        reasons: signal.reasons,
        invalidationConditions: signal.invalidationConditions,
      };

      const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({
          model: openAiModel,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'Anda adalah analis trading kuantitatif profesional. Tugas Anda HANYA menjelaskan data hasil perhitungan Technical Analysis Engine dalam Bahasa Indonesia yang ringkas, objektif, dan profesional. JANGAN mengubah atau mengarang angka Entry, Stop Loss, Take Profit, maupun sinyal. Balas hanya dalam JSON valid dengan key: marketCondition, signalRationale, indicatorSummary, riskNotes, bullishScenario, bearishScenario.',
            },
            {
              role: 'user',
              content: JSON.stringify(promptPayload),
            },
          ],
        }),
      });

      if (!aiRes.ok) {
        throw new Error(`OpenAI API mengembalikan status ${aiRes.status}`);
      }

      const completion = (await aiRes.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawText = completion.choices?.[0]?.message?.content;
      if (!rawText) {
        throw new Error('Respons OpenAI kosong.');
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const requiredKeys = [
        'marketCondition',
        'signalRationale',
        'indicatorSummary',
        'riskNotes',
        'bullishScenario',
        'bearishScenario',
      ] as const;

      for (const k of requiredKeys) {
        if (typeof parsed[k] !== 'string' || !parsed[k]) {
          throw new Error(`Field AI "${k}" tidak valid.`);
        }
      }

      res.json({
        configured: true,
        status: 'READY',
        model: openAiModel,
        marketCondition: parsed.marketCondition as string,
        signalRationale: parsed.signalRationale as string,
        indicatorSummary: parsed.indicatorSummary as string,
        riskNotes: parsed.riskNotes as string,
        bullishScenario: parsed.bullishScenario as string,
        bearishScenario: parsed.bearishScenario as string,
        generatedAt: new Date().toISOString(),
      } satisfies AIExplanation);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal memproses ringkasan AI.';
      res.status(502).json({
        configured: true,
        status: 'ERROR',
        marketCondition: 'Ringkasan AI tidak tersedia saat ini.',
        signalRationale: signal.reasons.join(' '),
        indicatorSummary: `Tren ${signal.trend.direction}, RSI(14) ${signal.indicators.rsi14?.toFixed(1) ?? '-'}.`,
        riskNotes: 'Gunakan parameter kalkulasi mesin teknikal secara langsung.',
        bullishScenario: '-',
        bearishScenario: '-',
        generatedAt: new Date().toISOString(),
        error: msg,
      } satisfies AIExplanation);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output tidak ditemukan. Jalankan npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Stockity AI Analyzer server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
