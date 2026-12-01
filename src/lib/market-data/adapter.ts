import type {
  AIExplanation,
  BackendProviderStatus,
  DataMode,
  MarketDataResponse,
  Timeframe,
  TradingSignal,
} from '../../types/trading';
import { validateCandles } from '../indicators';

async function fetchWithRetry(
  url: string,
  options?: RequestInit,
  maxRetries = 2
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.status >= 500 && attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
        continue;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('Gagal terhubung ke server market data.');
}

/**
 * Checks which server-side integrations (Market Provider / OpenAI) are configured.
 */
export async function fetchProviderStatus(): Promise<BackendProviderStatus> {
  const res = await fetchWithRetry('/api/market/status');
  if (!res.ok) {
    throw new Error(`Status server tidak tersedia (${res.status})`);
  }
  const data = (await res.json()) as BackendProviderStatus;
  return data;
}

/**
 * Fetches OHLCV candles from backend adapter (DEMO static dataset or configured LIVE API provider).
 */
export async function fetchMarketData(
  symbol: string,
  timeframe: Timeframe,
  mode: DataMode
): Promise<MarketDataResponse> {
  const params = new URLSearchParams({
    symbol,
    timeframe,
    mode,
  });
  const res = await fetchWithRetry(`/api/market/candles?${params.toString()}`);
  const payload = await res.json();

  if (!res.ok) {
    throw new Error(payload?.message || `Gagal memuat data market (${res.status}).`);
  }

  const data = payload as MarketDataResponse;
  const validation = validateCandles(data.candles);
  if (!validation.valid) {
    throw new Error(`Validasi data candle gagal: ${validation.errors[0]}`);
  }

  return data;
}

/**
 * Requests optional AI narrative explanation from backend OpenAI route.
 * Never blocks technical analysis if unconfigured or failing.
 */
export async function fetchAIExplanation(signal: TradingSignal): Promise<AIExplanation> {
  const res = await fetch('/api/analysis/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ signal }),
  });

  const data = (await res.json()) as AIExplanation;
  return data;
}
