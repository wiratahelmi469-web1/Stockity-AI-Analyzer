import type {
  BollingerSeries,
  Candle,
  MACDSeries,
} from '../../types/trading';

export interface CandleValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validates OHLCV candle array integrity and ascending Unix timestamps.
 */
export function validateCandles(candles: Candle[]): CandleValidationResult {
  const errors: string[] = [];
  if (!Array.isArray(candles) || candles.length === 0) {
    return { valid: false, errors: ['Dataset candle kosong.'] };
  }

  let prevTime = -Infinity;
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    if (
      !Number.isFinite(c.time) ||
      !Number.isFinite(c.open) ||
      !Number.isFinite(c.high) ||
      !Number.isFinite(c.low) ||
      !Number.isFinite(c.close) ||
      !Number.isFinite(c.volume)
    ) {
      errors.push(`Candle index ${i} mengandung nilai non-numerik.`);
      break;
    }
    if (c.time <= prevTime) {
      errors.push(`Timestamp tidak berurutan naik pada index ${i}.`);
      break;
    }
    if (c.high < Math.max(c.open, c.close) || c.low > Math.min(c.open, c.close)) {
      errors.push(`Struktur OHLC tidak konsisten pada index ${i}.`);
      break;
    }
    if (c.volume < 0) {
      errors.push(`Volume negatif pada index ${i}.`);
      break;
    }
    prevTime = c.time;
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Simple Moving Average (SMA).
 */
export function calculateSMA(values: number[], period: number): (number | null)[] {
  if (period <= 0 || !Number.isInteger(period)) {
    throw new Error('Periode SMA harus bilangan bulat positif.');
  }
  const result: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period) {
    return result;
  }

  let windowSum = 0;
  for (let i = 0; i < values.length; i++) {
    windowSum += values[i];
    if (i >= period) {
      windowSum -= values[i - period];
    }
    if (i >= period - 1) {
      result[i] = windowSum / period;
    }
  }
  return result;
}

/**
 * Exponential Moving Average (EMA) initialized with SMA for the first period.
 */
export function calculateEMA(values: number[], period: number): (number | null)[] {
  if (period <= 0 || !Number.isInteger(period)) {
    throw new Error('Periode EMA harus bilangan bulat positif.');
  }
  const result: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period) {
    return result;
  }

  let seedSum = 0;
  for (let i = 0; i < period; i++) {
    seedSum += values[i];
  }

  const k = 2 / (period + 1);
  let prevEma = seedSum / period;
  result[period - 1] = prevEma;

  for (let i = period; i < values.length; i++) {
    prevEma = (values[i] - prevEma) * k + prevEma;
    result[i] = prevEma;
  }

  return result;
}

/**
 * Relative Strength Index (RSI) using Wilder's smoothing method.
 */
export function calculateRSI(closes: number[], period = 14): (number | null)[] {
  if (period <= 0 || !Number.isInteger(period)) {
    throw new Error('Periode RSI harus bilangan bulat positif.');
  }
  const result: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length <= period) {
    return result;
  }

  let gainSum = 0;
  let lossSum = 0;

  for (let i = 1; i <= period; i++) {
    const change = closes[i] - closes[i - 1];
    if (change >= 0) {
      gainSum += change;
    } else {
      lossSum += Math.abs(change);
    }
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;
  result[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;

    if (avgLoss === 0 && avgGain === 0) {
      result[i] = 50;
    } else if (avgLoss === 0) {
      result[i] = 100;
    } else {
      const rs = avgGain / avgLoss;
      result[i] = 100 - 100 / (1 + rs);
    }
  }

  return result;
}

/**
 * Moving Average Convergence Divergence (MACD 12, 26, 9).
 */
export function calculateMACD(
  closes: number[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): MACDSeries {
  const len = closes.length;
  const macdLine: (number | null)[] = new Array(len).fill(null);
  const signalLine: (number | null)[] = new Array(len).fill(null);
  const histogram: (number | null)[] = new Array(len).fill(null);

  if (len < slowPeriod) {
    return { macdLine, signalLine, histogram };
  }

  const fastEma = calculateEMA(closes, fastPeriod);
  const slowEma = calculateEMA(closes, slowPeriod);

  const validMacdValues: number[] = [];
  const validIndices: number[] = [];

  for (let i = 0; i < len; i++) {
    const f = fastEma[i];
    const s = slowEma[i];
    if (f !== null && s !== null) {
      const val = f - s;
      macdLine[i] = val;
      validMacdValues.push(val);
      validIndices.push(i);
    }
  }

  const signalEma = calculateEMA(validMacdValues, signalPeriod);
  for (let j = 0; j < validIndices.length; j++) {
    const idx = validIndices[j];
    const sig = signalEma[j];
    if (sig !== null && macdLine[idx] !== null) {
      signalLine[idx] = sig;
      histogram[idx] = (macdLine[idx] as number) - sig;
    }
  }

  return { macdLine, signalLine, histogram };
}

/**
 * Bollinger Bands (20, 2) using population standard deviation.
 */
export function calculateBollingerBands(
  closes: number[],
  period = 20,
  stdDevMultiplier = 2
): BollingerSeries {
  const len = closes.length;
  const upper: (number | null)[] = new Array(len).fill(null);
  const middle: (number | null)[] = calculateSMA(closes, period);
  const lower: (number | null)[] = new Array(len).fill(null);
  const bandwidth: (number | null)[] = new Array(len).fill(null);

  for (let i = period - 1; i < len; i++) {
    const mid = middle[i];
    if (mid === null) continue;

    let varianceSum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = closes[j] - mid;
      varianceSum += diff * diff;
    }
    const stdDev = Math.sqrt(varianceSum / period);
    const up = mid + stdDevMultiplier * stdDev;
    const low = mid - stdDevMultiplier * stdDev;

    upper[i] = up;
    lower[i] = low;
    bandwidth[i] = mid !== 0 ? ((up - low) / mid) * 100 : 0;
  }

  return { upper, middle, lower, bandwidth };
}

/**
 * Average True Range (ATR 14) using Wilder smoothing.
 */
export function calculateATR(candles: Candle[], period = 14): (number | null)[] {
  const len = candles.length;
  const result: (number | null)[] = new Array(len).fill(null);
  if (len < period) {
    return result;
  }

  const trueRanges: number[] = new Array(len).fill(0);
  trueRanges[0] = candles[0].high - candles[0].low;

  for (let i = 1; i < len; i++) {
    const highLow = candles[i].high - candles[i].low;
    const highPrevClose = Math.abs(candles[i].high - candles[i - 1].close);
    const lowPrevClose = Math.abs(candles[i].low - candles[i - 1].close);
    trueRanges[i] = Math.max(highLow, highPrevClose, lowPrevClose);
  }

  let trSum = 0;
  for (let i = 0; i < period; i++) {
    trSum += trueRanges[i];
  }

  let prevAtr = trSum / period;
  result[period - 1] = prevAtr;

  for (let i = period; i < len; i++) {
    prevAtr = (prevAtr * (period - 1) + trueRanges[i]) / period;
    result[i] = prevAtr;
  }

  return result;
}
