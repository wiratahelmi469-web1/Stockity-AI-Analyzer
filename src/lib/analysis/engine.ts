import type {
  AnalysisBundle,
  Candle,
  CandleConfirmation,
  DataMode,
  IndicatorSeriesBundle,
  IndicatorSnapshot,
  RiskConfig,
  SignalOutcomeStatus,
  SignalType,
  SupportResistanceResult,
  Timeframe,
  TradingSignal,
  TrendAnalysis,
} from '../../types/trading';
import {
  calculateATR,
  calculateBollingerBands,
  calculateEMA,
  calculateMACD,
  calculateRSI,
  validateCandles,
} from '../indicators';
import { findInstrument } from '../market-data/instruments';

export const MIN_CANDLES_REQUIRED = 205;

export const DEFAULT_RISK_CONFIG: RiskConfig = {
  accountBalance: 1000,
  riskPercent: 1.5,
  atrSlMultiplier: 1.5,
  minRiskReward: 1.5,
};

function roundPrice(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Detects market trend from EMA20/EMA50/EMA200 alignment and swing structure.
 */
export function detectTrend(
  candles: Candle[],
  ema20Series: (number | null)[],
  ema50Series: (number | null)[],
  ema200Series: (number | null)[]
): TrendAnalysis {
  const lastIdx = candles.length - 1;
  const close = candles[lastIdx].close;
  const ema20 = ema20Series[lastIdx];
  const ema50 = ema50Series[lastIdx];
  const ema200 = ema200Series[lastIdx];

  if (ema20 === null || ema50 === null || ema200 === null) {
    return {
      direction: 'SIDEWAYS',
      strength: 'WEAK',
      emaAlignment: 'EMA 200 belum terbentuk penuh',
      structure: 'Data struktur belum mencukupi',
    };
  }

  // Evaluate recent 30-candle swing structure (first half vs second half)
  const window = candles.slice(-30);
  const half = Math.floor(window.length / 2);
  const firstHalf = window.slice(0, half);
  const secondHalf = window.slice(half);

  const prevHigh = Math.max(...firstHalf.map((c) => c.high));
  const prevLow = Math.min(...firstHalf.map((c) => c.low));
  const currHigh = Math.max(...secondHalf.map((c) => c.high));
  const currLow = Math.min(...secondHalf.map((c) => c.low));

  const higherHighs = currHigh > prevHigh;
  const higherLows = currLow > prevLow;
  const lowerHighs = currHigh < prevHigh;
  const lowerLows = currLow < prevLow;

  const fullBullEma = ema20 > ema50 && ema50 > ema200;
  const shortBullEma = ema20 > ema50 && close > ema20;
  const fullBearEma = ema20 < ema50 && ema50 < ema200;
  const shortBearEma = ema20 < ema50 && close < ema20;

  if (fullBullEma && close > ema50) {
    const strength = higherHighs && higherLows && close > ema20 ? 'STRONG' : 'MODERATE';
    return {
      direction: 'BULLISH',
      strength,
      emaAlignment: 'EMA 20 > EMA 50 > EMA 200 (Bullish Stack)',
      structure:
        higherHighs && higherLows
          ? 'Higher High & Higher Low terbentuk'
          : 'Harga bertahan di atas EMA 50 & EMA 200',
    };
  }

  if (fullBearEma && close < ema50) {
    const strength = lowerHighs && lowerLows && close < ema20 ? 'STRONG' : 'MODERATE';
    return {
      direction: 'BEARISH',
      strength,
      emaAlignment: 'EMA 20 < EMA 50 < EMA 200 (Bearish Stack)',
      structure:
        lowerHighs && lowerLows
          ? 'Lower High & Lower Low terbentuk'
          : 'Harga tertekan di bawah EMA 50 & EMA 200',
    };
  }

  if (shortBullEma && higherLows) {
    return {
      direction: 'BULLISH',
      strength: 'WEAK',
      emaAlignment: 'EMA 20 > EMA 50 (Pemulihan jangka pendek)',
      structure: 'Higher Low terbentuk, menguji area EMA 200',
    };
  }

  if (shortBearEma && lowerHighs) {
    return {
      direction: 'BEARISH',
      strength: 'WEAK',
      emaAlignment: 'EMA 20 < EMA 50 (Pelemahan jangka pendek)',
      structure: 'Lower High terbentuk di bawah rata-rata dinamis',
    };
  }

  return {
    direction: 'SIDEWAYS',
    strength: 'WEAK',
    emaAlignment: 'EMA 20 / 50 / 200 saling berpotongan atau datar',
    structure: 'Konsolidasi rentang (belum ada dominasi arah yang jelas)',
  };
}

/**
 * Clusters nearby price levels within tolerance threshold.
 */
function clusterLevels(levels: number[], tolerance: number): number[] {
  if (levels.length === 0) return [];
  const sorted = [...levels].sort((a, b) => a - b);
  const clusters: number[][] = [[sorted[0]]];

  for (let i = 1; i < sorted.length; i++) {
    const lastCluster = clusters[clusters.length - 1];
    const clusterAvg = lastCluster.reduce((acc, v) => acc + v, 0) / lastCluster.length;
    if (Math.abs(sorted[i] - clusterAvg) <= tolerance) {
      lastCluster.push(sorted[i]);
    } else {
      clusters.push([sorted[i]]);
    }
  }

  return clusters.map((group) => group.reduce((acc, v) => acc + v, 0) / group.length);
}

/**
 * Detects key Support and Resistance levels using fractal pivot points over recent lookback candles.
 */
export function detectSupportResistance(
  candles: Candle[],
  atrValue: number | null,
  decimals = 4,
  pivotWindow = 4
): SupportResistanceResult {
  if (candles.length < pivotWindow * 2 + 5) {
    return {
      supports: [],
      resistances: [],
      nearestSupport: null,
      nearestResistance: null,
    };
  }

  const recent = candles.slice(-140);
  const currentClose = recent[recent.length - 1].close;
  const rawHighs: number[] = [];
  const rawLows: number[] = [];

  for (let i = pivotWindow; i < recent.length - pivotWindow; i++) {
    const center = recent[i];
    let isPivotHigh = true;
    let isPivotLow = true;

    for (let j = i - pivotWindow; j <= i + pivotWindow; j++) {
      if (j === i) continue;
      if (recent[j].high >= center.high) isPivotHigh = false;
      if (recent[j].low <= center.low) isPivotLow = false;
    }

    if (isPivotHigh) rawHighs.push(center.high);
    if (isPivotLow) rawLows.push(center.low);
  }

  const tolerance = atrValue && atrValue > 0 ? atrValue * 0.45 : currentClose * 0.002;
  const allLevels = clusterLevels([...rawHighs, ...rawLows], tolerance).map((lvl) =>
    roundPrice(lvl, decimals)
  );

  const supports = allLevels
    .filter((lvl) => lvl < currentClose)
    .sort((a, b) => b - a)
    .slice(0, 3);

  const resistances = allLevels
    .filter((lvl) => lvl > currentClose)
    .sort((a, b) => a - b)
    .slice(0, 3);

  return {
    supports,
    resistances,
    nearestSupport: supports[0] ?? null,
    nearestResistance: resistances[0] ?? null,
  };
}

/**
 * Detects price-action candlestick confirmation on the most recent candles.
 */
export function detectCandleConfirmation(candles: Candle[]): CandleConfirmation {
  if (candles.length < 3) {
    return {
      detected: false,
      pattern: 'Tidak Ada Konfirmasi',
      bias: 'NEUTRAL',
      description: 'Jumlah candle belum cukup untuk validasi pola.',
    };
  }

  const curr = candles[candles.length - 1];
  const prev = candles[candles.length - 2];

  const currBody = Math.abs(curr.close - curr.open);
  const currRange = Math.max(curr.high - curr.low, 1e-9);
  const prevBody = Math.abs(prev.close - prev.open);
  const upperWick = curr.high - Math.max(curr.open, curr.close);
  const lowerWick = Math.min(curr.open, curr.close) - curr.low;

  const isCurrBull = curr.close > curr.open;
  const isCurrBear = curr.close < curr.open;
  const isPrevBull = prev.close > prev.open;
  const isPrevBear = prev.close < prev.open;

  // Bullish Engulfing
  if (
    isCurrBull &&
    isPrevBear &&
    curr.close >= prev.open &&
    curr.open <= prev.close &&
    currBody > prevBody * 1.05
  ) {
    return {
      detected: true,
      pattern: 'Bullish Engulfing',
      bias: 'BULLISH',
      description: 'Candle bullish menutup penuh body candle bearish sebelumnya.',
    };
  }

  // Bearish Engulfing
  if (
    isCurrBear &&
    isPrevBull &&
    curr.close <= prev.open &&
    curr.open >= prev.close &&
    currBody > prevBody * 1.05
  ) {
    return {
      detected: true,
      pattern: 'Bearish Engulfing',
      bias: 'BEARISH',
      description: 'Candle bearish menutup penuh body candle bullish sebelumnya.',
    };
  }

  // Bullish Hammer / Pin Bar
  if (lowerWick >= currBody * 1.8 && upperWick <= currBody * 0.7 && currBody / currRange >= 0.15) {
    return {
      detected: true,
      pattern: 'Bullish Pin Bar / Hammer',
      bias: 'BULLISH',
      description: 'Penolakan kuat pada ekor bawah menandakan minat beli masuk.',
    };
  }

  // Bearish Shooting Star / Pin Bar
  if (upperWick >= currBody * 1.8 && lowerWick <= currBody * 0.7 && currBody / currRange >= 0.15) {
    return {
      detected: true,
      pattern: 'Bearish Shooting Star',
      bias: 'BEARISH',
      description: 'Penolakan kuat pada ekor atas menandakan tekanan jual.',
    };
  }

  // Strong Momentum Candle
  if (currBody / currRange >= 0.62) {
    if (isCurrBull) {
      return {
        detected: true,
        pattern: 'Bullish Momentum Candle',
        bias: 'BULLISH',
        description: 'Body bullish dominan (>=62% rentang) dengan wick minimal.',
      };
    }
    if (isCurrBear) {
      return {
        detected: true,
        pattern: 'Bearish Momentum Candle',
        bias: 'BEARISH',
        description: 'Body bearish dominan (>=62% rentang) dengan tekanan jual konsisten.',
      };
    }
  }

  return {
    detected: false,
    pattern: 'Konsolidasi / Doji',
    bias: 'NEUTRAL',
    description: 'Belum ada penutupan candle konfirmasi arah yang tegas.',
  };
}

/**
 * Computes full indicator series bundle without duplicate computations.
 */
export function computeIndicatorSeries(candles: Candle[]): IndicatorSeriesBundle {
  const closes = candles.map((c) => c.close);
  return {
    ema20: calculateEMA(closes, 20),
    ema50: calculateEMA(closes, 50),
    ema200: calculateEMA(closes, 200),
    rsi14: calculateRSI(closes, 14),
    macd: calculateMACD(closes, 12, 26, 9),
    bollingerBands: calculateBollingerBands(closes, 20, 2),
    atr14: calculateATR(candles, 14),
  };
}

/**
 * Generates deterministic BUY / SELL / WAIT signal with Entry, SL, TP1, TP2, and invalidation rules.
 */
export function generateSignal(
  candles: Candle[],
  symbol: string,
  timeframe: Timeframe,
  dataMode: DataMode,
  isSimulated: boolean,
  riskConfig: RiskConfig = DEFAULT_RISK_CONFIG,
  precomputedSeries?: IndicatorSeriesBundle
): TradingSignal {
  const instrument = findInstrument(symbol);
  const decimals = instrument?.decimals ?? 4;
  const series = precomputedSeries ?? computeIndicatorSeries(candles);

  const lastIdx = candles.length - 1;
  const lastCandle = candles[Math.max(0, lastIdx)];
  const ema20 = lastIdx >= 0 ? series.ema20[lastIdx] : null;
  const ema50 = lastIdx >= 0 ? series.ema50[lastIdx] : null;
  const ema200 = lastIdx >= 0 ? series.ema200[lastIdx] : null;
  const rsi14 = lastIdx >= 0 ? series.rsi14[lastIdx] : null;
  const macdVal = lastIdx >= 0 ? series.macd.macdLine[lastIdx] : null;
  const macdSig = lastIdx >= 0 ? series.macd.signalLine[lastIdx] : null;
  const macdHist = lastIdx >= 0 ? series.macd.histogram[lastIdx] : null;
  const prevMacdHist = lastIdx >= 1 ? series.macd.histogram[lastIdx - 1] : null;
  const bbUpper = lastIdx >= 0 ? series.bollingerBands.upper[lastIdx] : null;
  const bbMid = lastIdx >= 0 ? series.bollingerBands.middle[lastIdx] : null;
  const bbLower = lastIdx >= 0 ? series.bollingerBands.lower[lastIdx] : null;
  const bbWidth = lastIdx >= 0 ? series.bollingerBands.bandwidth[lastIdx] : null;
  const atr14 = lastIdx >= 0 ? series.atr14[lastIdx] : null;

  const indicators: IndicatorSnapshot = {
    ema20,
    ema50,
    ema200,
    rsi14,
    macd: {
      macd: macdVal,
      signal: macdSig,
      histogram: macdHist,
      prevHistogram: prevMacdHist,
    },
    bollingerBands: {
      upper: bbUpper,
      middle: bbMid,
      lower: bbLower,
      bandwidth: bbWidth,
    },
    atr14,
  };

  const validation = validateCandles(candles);
  const trend = detectTrend(candles, series.ema20, series.ema50, series.ema200);
  const supportResistance = detectSupportResistance(candles, atr14, decimals);
  const candleConfirmation = detectCandleConfirmation(candles);

  const analyzedAt = new Date().toISOString();
  const signalId = `${symbol}-${timeframe}-${lastCandle?.time ?? 0}`;

  if (
    !validation.valid ||
    candles.length < MIN_CANDLES_REQUIRED ||
    ema20 === null ||
    ema50 === null ||
    ema200 === null ||
    rsi14 === null ||
    macdVal === null ||
    macdSig === null ||
    macdHist === null ||
    atr14 === null ||
    bbUpper === null ||
    bbLower === null
  ) {
    return {
      id: signalId,
      symbol,
      timeframe,
      signal: 'WAIT',
      entryPrice: null,
      entryZone: null,
      stopLoss: null,
      takeProfit1: null,
      takeProfit2: null,
      riskReward1: null,
      riskReward2: null,
      positionSizeUnits: null,
      confidenceScore: 0,
      analyzedAt,
      candleTimestamp: lastCandle?.time ?? 0,
      dataMode,
      isSimulated,
      reasons: [
        !validation.valid
          ? `Validasi data gagal: ${validation.errors[0]}`
          : `Data historis tidak mencukupi (${candles.length}/${MIN_CANDLES_REQUIRED} candle minimum untuk EMA 200).`,
      ],
      warnings: ['Sinyal tidak diterbitkan sampai data indikator lengkap dan valid.'],
      invalidationConditions: ['Tunggu ketersediaan minimal 205 candle OHLCV yang valid.'],
      trend,
      supportResistance,
      candleConfirmation,
      indicators,
    };
  }

  const close = lastCandle.close;
  const reasons: string[] = [];
  const warnings: string[] = [];

  // Score BUY & SELL criteria independently (0..100 scale)
  let buyScore = 0;
  let sellScore = 0;
  const buyReasons: string[] = [];
  const sellReasons: string[] = [];

  // 1. Trend & Structure (25 pts)
  if (trend.direction === 'BULLISH') {
    buyScore += trend.strength === 'STRONG' ? 25 : trend.strength === 'MODERATE' ? 20 : 14;
    buyReasons.push(`Struktur tren bullish (${trend.structure}).`);
  } else if (trend.direction === 'BEARISH') {
    sellScore += trend.strength === 'STRONG' ? 25 : trend.strength === 'MODERATE' ? 20 : 14;
    sellReasons.push(`Struktur tren bearish (${trend.structure}).`);
  }

  // 2. EMA Confirmation (20 pts)
  if (close > ema20 && ema20 > ema50 && ema50 > ema200) {
    buyScore += 20;
    buyReasons.push('Harga di atas EMA 20 > EMA 50 > EMA 200 mengonfirmasi momentum naik.');
  } else if (close > ema20 && ema20 > ema50) {
    buyScore += 14;
    buyReasons.push('Harga bertahan di atas EMA 20 dan EMA 50.');
  }

  if (close < ema20 && ema20 < ema50 && ema50 < ema200) {
    sellScore += 20;
    sellReasons.push('Harga di bawah EMA 20 < EMA 50 < EMA 200 mengonfirmasi tekanan turun.');
  } else if (close < ema20 && ema20 < ema50) {
    sellScore += 14;
    sellReasons.push('Harga tertahan di bawah EMA 20 dan EMA 50.');
  }

  // 3. Momentum RSI 14 (15 pts)
  if (rsi14 >= 48 && rsi14 <= 69) {
    buyScore += 15;
    buyReasons.push(`RSI(14) di ${rsi14.toFixed(1)} menunjukkan momentum bullish sehat (belum jenuh beli).`);
  } else if (rsi14 > 69 && rsi14 <= 76) {
    buyScore += 7;
    warnings.push(`RSI(14) di ${rsi14.toFixed(1)} mendekati area overbought.`);
  } else if (rsi14 > 76) {
    warnings.push(`RSI(14) overbought ekstrem (${rsi14.toFixed(1)}), berisiko pullback.`);
  }

  if (rsi14 <= 52 && rsi14 >= 31) {
    sellScore += 15;
    sellReasons.push(`RSI(14) di ${rsi14.toFixed(1)} menunjukkan momentum bearish sehat (belum jenuh jual).`);
  } else if (rsi14 < 31 && rsi14 >= 24) {
    sellScore += 7;
    warnings.push(`RSI(14) di ${rsi14.toFixed(1)} mendekati area oversold.`);
  } else if (rsi14 < 24) {
    warnings.push(`RSI(14) oversold ekstrem (${rsi14.toFixed(1)}), berisiko pantulan teknikal.`);
  }

  // 4. MACD (12, 26, 9) Confirmation (15 pts)
  const macdExpandingBull = prevMacdHist !== null && macdHist > prevMacdHist;
  const macdExpandingBear = prevMacdHist !== null && macdHist < prevMacdHist;

  if (macdVal > macdSig && macdHist > 0) {
    buyScore += macdExpandingBull ? 15 : 11;
    buyReasons.push('MACD berada di atas Signal Line dengan histogram positif.');
  } else if (macdExpandingBull && macdVal > macdSig) {
    buyScore += 10;
    buyReasons.push('Histogram MACD berbalik menguat di atas Signal Line.');
  }

  if (macdVal < macdSig && macdHist < 0) {
    sellScore += macdExpandingBear ? 15 : 11;
    sellReasons.push('MACD berada di bawah Signal Line dengan histogram negatif.');
  } else if (macdExpandingBear && macdVal < macdSig) {
    sellScore += 10;
    sellReasons.push('Histogram MACD berbalik melemah di bawah Signal Line.');
  }

  // 5. Support / Resistance Reaction or Breakout Validation (15 pts)
  const nearSupport =
    supportResistance.nearestSupport !== null &&
    Math.abs(close - supportResistance.nearestSupport) <= atr14 * 2.2;
  const nearResistance =
    supportResistance.nearestResistance !== null &&
    Math.abs(supportResistance.nearestResistance - close) <= atr14 * 2.2;

  const bbBreakoutUp = close > (bbMid ?? close) && close <= bbUpper + atr14 * 0.35;
  const bbBreakdownDown = close < (bbMid ?? close) && close >= bbLower - atr14 * 0.35;

  if (nearSupport) {
    buyScore += 15;
    buyReasons.push(
      `Harga bereaksi positif dekat area Support ${supportResistance.nearestSupport!.toFixed(decimals)}.`
    );
  } else if (bbBreakoutUp && trend.direction === 'BULLISH') {
    buyScore += 11;
    buyReasons.push('Harga menembus dan bertahan di atas Bollinger Middle Band.');
  }

  if (nearResistance) {
    sellScore += 15;
    sellReasons.push(
      `Harga tertahan dekat area Resistance ${supportResistance.nearestResistance!.toFixed(decimals)}.`
    );
  } else if (bbBreakdownDown && trend.direction === 'BEARISH') {
    sellScore += 11;
    sellReasons.push('Harga menembus dan tertahan di bawah Bollinger Middle Band.');
  }

  // 6. Candlestick Confirmation (10 pts)
  if (candleConfirmation.detected && candleConfirmation.bias === 'BULLISH') {
    buyScore += 10;
    buyReasons.push(`Konfirmasi candlestick: ${candleConfirmation.pattern}.`);
  } else if (candleConfirmation.detected && candleConfirmation.bias === 'BEARISH') {
    sellScore += 10;
    sellReasons.push(`Konfirmasi candlestick: ${candleConfirmation.pattern}.`);
  }

  // Volatility sanity check
  const atrRatio = close > 0 ? atr14 / close : 0;
  const lowVolatility = (bbWidth !== null && bbWidth < 0.25) || atrRatio < 0.00025;
  if (lowVolatility) {
    warnings.push('Volatilitas sangat rendah (Bollinger squeeze); risiko sinyal palsu meningkat.');
  }

  // Determine final decision
  let finalSignal: SignalType = 'WAIT';
  let confidenceScore = 0;

  const conflictMargin = Math.abs(buyScore - sellScore);

  if (
    trend.direction === 'BULLISH' &&
    buyScore >= 65 &&
    conflictMargin >= 25 &&
    !lowVolatility &&
    rsi14 <= 75 &&
    candleConfirmation.bias !== 'BEARISH'
  ) {
    finalSignal = 'BUY';
    confidenceScore = Math.min(96, buyScore);
    reasons.push(...buyReasons);
  } else if (
    trend.direction === 'BEARISH' &&
    sellScore >= 65 &&
    conflictMargin >= 25 &&
    !lowVolatility &&
    rsi14 >= 25 &&
    candleConfirmation.bias !== 'BULLISH'
  ) {
    finalSignal = 'SELL';
    confidenceScore = Math.min(96, sellScore);
    reasons.push(...sellReasons);
  } else {
    finalSignal = 'WAIT';
    confidenceScore = Math.max(20, Math.min(58, Math.max(buyScore, sellScore)));
    if (trend.direction === 'SIDEWAYS') {
      reasons.push('Market berada dalam kondisi sideways / konsolidasi tanpa dominasi tren.');
    }
    if (conflictMargin < 25) {
      reasons.push(
        `Indikator saling bertentangan (Skor konfirmasi Bullish ${buyScore} vs Bearish ${sellScore}).`
      );
    }
    if (!candleConfirmation.detected) {
      reasons.push('Belum terdapat pola penutupan candlestick yang mengonfirmasi entry.');
    }
    if (reasons.length === 0) {
      reasons.push('Konfirmasi tren, momentum, dan struktur belum memenuhi ambang batas sinyal.');
    }
  }

  if (finalSignal === 'WAIT') {
    return {
      id: signalId,
      symbol,
      timeframe,
      signal: 'WAIT',
      entryPrice: null,
      entryZone: null,
      stopLoss: null,
      takeProfit1: null,
      takeProfit2: null,
      riskReward1: null,
      riskReward2: null,
      positionSizeUnits: null,
      confidenceScore,
      analyzedAt,
      candleTimestamp: lastCandle.time,
      dataMode,
      isSimulated,
      reasons,
      warnings,
      invalidationConditions: [
        'Tunggu penutupan candle yang mengonfirmasi arah tren baru disertai keselarasan MACD dan RSI.',
      ],
      trend,
      supportResistance,
      candleConfirmation,
      indicators,
    };
  }

  // Calculate deterministic Entry, Stop Loss, Take Profit 1 & 2, Risk/Reward, and Position Sizing
  const slMultiplier = Math.max(0.8, Math.min(3.5, riskConfig.atrSlMultiplier));
  const minRR = Math.max(1.1, Math.min(4.0, riskConfig.minRiskReward));
  const recentWindow = candles.slice(-12);
  const recentSwingLow = Math.min(...recentWindow.map((c) => c.low));
  const recentSwingHigh = Math.max(...recentWindow.map((c) => c.high));

  const entryPrice = roundPrice(close, decimals);
  let entryZone: [number, number];
  let stopLoss: number;
  let takeProfit1: number;
  let takeProfit2: number;

  if (finalSignal === 'BUY') {
    const zoneLow = roundPrice(close - atr14 * 0.25, decimals);
    const zoneHigh = roundPrice(close + atr14 * 0.12, decimals);
    entryZone = [zoneLow, zoneHigh];

    const atrSl = close - atr14 * slMultiplier;
    const swingSl = recentSwingLow - atr14 * 0.3;
    const rawSl = Math.min(atrSl, swingSl);
    const maxAllowedDistance = atr14 * (slMultiplier + 1.0);
    const minAllowedDistance = atr14 * 0.75;
    const clampedDistance = Math.max(
      minAllowedDistance,
      Math.min(maxAllowedDistance, close - rawSl)
    );
    stopLoss = roundPrice(close - clampedDistance, decimals);

    const riskDistance = Math.max(entryPrice - stopLoss, atr14 * 0.5);
    const minTp1 = entryPrice + riskDistance * minRR;
    const nearestRes = supportResistance.nearestResistance;
    const tp1Raw =
      nearestRes !== null && nearestRes >= minTp1 ? nearestRes : minTp1;
    takeProfit1 = roundPrice(tp1Raw, decimals);

    const secondRes = supportResistance.resistances[1] ?? null;
    const minTp2 = entryPrice + riskDistance * Math.max(minRR + 0.9, 2.4);
    const tp2Raw =
      secondRes !== null && secondRes > takeProfit1 + riskDistance * 0.4
        ? Math.max(secondRes, minTp2)
        : minTp2;
    takeProfit2 = roundPrice(tp2Raw, decimals);
  } else {
    // SELL
    const zoneLow = roundPrice(close - atr14 * 0.12, decimals);
    const zoneHigh = roundPrice(close + atr14 * 0.25, decimals);
    entryZone = [zoneLow, zoneHigh];

    const atrSl = close + atr14 * slMultiplier;
    const swingSl = recentSwingHigh + atr14 * 0.3;
    const rawSl = Math.max(atrSl, swingSl);
    const maxAllowedDistance = atr14 * (slMultiplier + 1.0);
    const minAllowedDistance = atr14 * 0.75;
    const clampedDistance = Math.max(
      minAllowedDistance,
      Math.min(maxAllowedDistance, rawSl - close)
    );
    stopLoss = roundPrice(close + clampedDistance, decimals);

    const riskDistance = Math.max(stopLoss - entryPrice, atr14 * 0.5);
    const minTp1 = entryPrice - riskDistance * minRR;
    const nearestSup = supportResistance.nearestSupport;
    const tp1Raw =
      nearestSup !== null && nearestSup <= minTp1 ? nearestSup : minTp1;
    takeProfit1 = roundPrice(tp1Raw, decimals);

    const secondSup = supportResistance.supports[1] ?? null;
    const minTp2 = entryPrice - riskDistance * Math.max(minRR + 0.9, 2.4);
    const tp2Raw =
      secondSup !== null && secondSup < takeProfit1 - riskDistance * 0.4
        ? Math.min(secondSup, minTp2)
        : minTp2;
    takeProfit2 = roundPrice(tp2Raw, decimals);
  }

  const riskDist = Math.abs(entryPrice - stopLoss);
  const reward1Dist = Math.abs(takeProfit1 - entryPrice);
  const reward2Dist = Math.abs(takeProfit2 - entryPrice);

  const riskReward1 = riskDist > 0 ? Number((reward1Dist / riskDist).toFixed(2)) : null;
  const riskReward2 = riskDist > 0 ? Number((reward2Dist / riskDist).toFixed(2)) : null;

  const riskAmountUsd = (riskConfig.accountBalance * riskConfig.riskPercent) / 100;
  const positionSizeUnits =
    riskDist > 0 ? Number((riskAmountUsd / riskDist).toFixed(4)) : null;

  const invalidationConditions =
    finalSignal === 'BUY'
      ? [
          `Candle ditutup di bawah Stop Loss (${stopLoss.toFixed(decimals)}).`,
          `Harga menembus ke bawah EMA 50 (${ema50.toFixed(decimals)}) disertai histogram MACD berbalik negatif.`,
        ]
      : [
          `Candle ditutup di atas Stop Loss (${stopLoss.toFixed(decimals)}).`,
          `Harga menembus ke atas EMA 50 (${ema50.toFixed(decimals)}) disertai histogram MACD berbalik positif.`,
        ];

  return {
    id: signalId,
    symbol,
    timeframe,
    signal: finalSignal,
    entryPrice,
    entryZone,
    stopLoss,
    takeProfit1,
    takeProfit2,
    riskReward1,
    riskReward2,
    positionSizeUnits,
    confidenceScore,
    analyzedAt,
    candleTimestamp: lastCandle.time,
    dataMode,
    isSimulated,
    reasons,
    warnings,
    invalidationConditions,
    trend,
    supportResistance,
    candleConfirmation,
    indicators,
  };
}

/**
 * Full analysis entry point returning both TradingSignal and full indicator series for chart plotting.
 */
export function analyzeCandles(
  candles: Candle[],
  symbol: string,
  timeframe: Timeframe,
  dataMode: DataMode,
  isSimulated: boolean,
  riskConfig: RiskConfig = DEFAULT_RISK_CONFIG
): AnalysisBundle {
  const series = computeIndicatorSeries(candles);
  const signal = generateSignal(
    candles,
    symbol,
    timeframe,
    dataMode,
    isSimulated,
    riskConfig,
    series
  );
  return { signal, series };
}

/**
 * Evaluates a previously recorded signal against current candle prices.
 */
export function evaluateSignalOutcome(
  signal: TradingSignal,
  currentPrice: number
): { status: SignalOutcomeStatus; note: string } {
  if (signal.signal === 'WAIT' || signal.entryPrice === null || signal.stopLoss === null) {
    return {
      status: 'WAIT_LOG',
      note: 'Sinyal WAIT dicatat sebagai observasi tanpa posisi entry.',
    };
  }

  if (signal.signal === 'BUY') {
    if (signal.takeProfit2 !== null && currentPrice >= signal.takeProfit2) {
      return {
        status: 'TP2_HIT',
        note: `Harga (${currentPrice}) mencapai atau melampaui Target TP2 (${signal.takeProfit2}).`,
      };
    }
    if (signal.takeProfit1 !== null && currentPrice >= signal.takeProfit1) {
      return {
        status: 'TP1_HIT',
        note: `Harga (${currentPrice}) mencapai Target TP1 (${signal.takeProfit1}).`,
      };
    }
    if (currentPrice <= signal.stopLoss) {
      return {
        status: 'SL_HIT',
        note: `Harga (${currentPrice}) menyentuh level pembatalan Stop Loss (${signal.stopLoss}).`,
      };
    }
    return {
      status: 'OPEN',
      note: `Posisi masih berada di antara SL (${signal.stopLoss}) dan TP1 (${signal.takeProfit1}).`,
    };
  }

  // SELL evaluation
  if (signal.takeProfit2 !== null && currentPrice <= signal.takeProfit2) {
    return {
      status: 'TP2_HIT',
      note: `Harga (${currentPrice}) mencapai atau melampaui Target TP2 (${signal.takeProfit2}).`,
    };
  }
  if (signal.takeProfit1 !== null && currentPrice <= signal.takeProfit1) {
    return {
      status: 'TP1_HIT',
      note: `Harga (${currentPrice}) mencapai Target TP1 (${signal.takeProfit1}).`,
    };
  }
  if (currentPrice >= signal.stopLoss) {
    return {
      status: 'SL_HIT',
      note: `Harga (${currentPrice}) menyentuh level pembatalan Stop Loss (${signal.stopLoss}).`,
    };
  }
  return {
    status: 'OPEN',
    note: `Posisi masih berada di antara TP1 (${signal.takeProfit1}) dan SL (${signal.stopLoss}).`,
  };
}
