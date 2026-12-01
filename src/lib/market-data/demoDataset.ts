import type { Candle, Timeframe } from '../../types/trading';
import { findInstrument, getTimeframeMeta } from './instruments';

interface RegimeProfile {
  basePrice: number;
  volatilityRatio: number;
  baseVolume: number;
  /** Defines the final 55-candle structural phase so deterministic datasets illustrate realistic BUY, SELL, and WAIT structures */
  endingRegime: 'BULLISH_PULLBACK' | 'BEARISH_REJECTION' | 'RANGE_CHOP';
}

const DEMO_PROFILES: Record<string, RegimeProfile> = {
  'EUR/USD': {
    basePrice: 1.0785,
    volatilityRatio: 0.0014,
    baseVolume: 18500,
    endingRegime: 'BULLISH_PULLBACK',
  },
  'GBP/USD': {
    basePrice: 1.269,
    volatilityRatio: 0.0016,
    baseVolume: 16200,
    endingRegime: 'BEARISH_REJECTION',
  },
  'USD/JPY': {
    basePrice: 151.4,
    volatilityRatio: 0.0018,
    baseVolume: 21400,
    endingRegime: 'RANGE_CHOP',
  },
  'XAU/USD': {
    basePrice: 2635.0,
    volatilityRatio: 0.0025,
    baseVolume: 32500,
    endingRegime: 'BULLISH_PULLBACK',
  },
  'BTC/USD': {
    basePrice: 91200.0,
    volatilityRatio: 0.0065,
    baseVolume: 4800,
    endingRegime: 'BULLISH_PULLBACK',
  },
  'ETH/USD': {
    basePrice: 3180.0,
    volatilityRatio: 0.0072,
    baseVolume: 14200,
    endingRegime: 'BEARISH_REJECTION',
  },
  US30: {
    basePrice: 43850.0,
    volatilityRatio: 0.0024,
    baseVolume: 11200,
    endingRegime: 'RANGE_CHOP',
  },
  NAS100: {
    basePrice: 20740.0,
    volatilityRatio: 0.0032,
    baseVolume: 15600,
    endingRegime: 'BULLISH_PULLBACK',
  },
  AAPL: {
    basePrice: 234.5,
    volatilityRatio: 0.0038,
    baseVolume: 42000,
    endingRegime: 'RANGE_CHOP',
  },
  TSLA: {
    basePrice: 342.0,
    volatilityRatio: 0.0062,
    baseVolume: 58000,
    endingRegime: 'BEARISH_REJECTION',
  },
};

/**
 * Deterministic LCG PRNG seeded per symbol + timeframe.
 * Produces identical static historical datasets on every call (never random live ticks).
 */
function createSeededRng(seedStr: string): () => number {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function roundToDecimals(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Generates 260 static, deterministic OHLCV candles for DEMO MODE.
 * Anchored to a fixed reference epoch (2026-11-30T16:00:00Z) aligned to timeframe.
 */
export function getDemoCandles(symbol: string, timeframe: Timeframe, count = 260): Candle[] {
  const instrument = findInstrument(symbol);
  if (!instrument) {
    throw new Error(`Instrumen tidak dikenali: ${symbol}`);
  }

  const profile = DEMO_PROFILES[symbol] ?? DEMO_PROFILES['EUR/USD'];
  const tfMeta = getTimeframeMeta(timeframe);
  const stepSeconds = tfMeta.seconds;

  // Fixed anchor epoch so DEMO MODE is strictly static historical data
  const anchorEpoch = Math.floor(Date.UTC(2026, 10, 30, 16, 0, 0) / 1000);
  const alignedEnd = Math.floor(anchorEpoch / stepSeconds) * stepSeconds;
  const startTime = alignedEnd - (count - 1) * stepSeconds;

  const rng = createSeededRng(`${symbol}:${timeframe}:v1`);
  const tfScale = Math.sqrt(stepSeconds / 3600);
  const volStep = profile.basePrice * profile.volatilityRatio * Math.max(0.45, Math.min(2.2, tfScale));

  const candles: Candle[] = [];
  let price = profile.basePrice;

  for (let i = 0; i < count; i++) {
    const time = startTime + i * stepSeconds;
    const progress = i / (count - 1);
    let drift = 0;

    if (profile.endingRegime === 'BULLISH_PULLBACK') {
      if (progress < 0.78) {
        drift = volStep * (0.08 + 0.14 * Math.sin(i * 0.21));
      } else if (progress < 0.94) {
        // Controlled pullback toward EMA20/50 support zone to reset RSI to ~45-58
        drift = -volStep * 0.16;
      } else {
        // Measured bullish resumption
        drift = volStep * 0.12;
      }
    } else if (profile.endingRegime === 'BEARISH_REJECTION') {
      if (progress < 0.78) {
        drift = -volStep * (0.08 + 0.14 * Math.sin(i * 0.19));
      } else if (progress < 0.94) {
        // Controlled relief rally into EMA20/50 resistance zone to reset RSI to ~42-55
        drift = volStep * 0.15;
      } else {
        // Measured bearish rejection
        drift = -volStep * 0.12;
      }
    } else {
      // Sideways / choppy consolidation
      drift = volStep * 0.24 * Math.sin(i * 0.34);
    }

    const noise = (rng() - 0.5) * volStep * 0.9;
    const open = price;
    let close = Math.max(profile.basePrice * 0.2, open + drift + noise);

    // Shape the final 2 candles cleanly for deterministic pattern detection without spiking RSI to extreme
    if (profile.endingRegime === 'BULLISH_PULLBACK' && i === count - 2) {
      close = open - volStep * 0.35;
    } else if (profile.endingRegime === 'BULLISH_PULLBACK' && i === count - 1) {
      close = open + volStep * 0.55;
    } else if (profile.endingRegime === 'BEARISH_REJECTION' && i === count - 2) {
      close = open + volStep * 0.35;
    } else if (profile.endingRegime === 'BEARISH_REJECTION' && i === count - 1) {
      close = open - volStep * 0.55;
    }

    const bodyHigh = Math.max(open, close);
    const bodyLow = Math.min(open, close);
    const upperWick = (0.15 + rng() * 0.55) * volStep;
    const lowerWick = (0.15 + rng() * 0.55) * volStep;

    const rOpen = roundToDecimals(open, instrument.decimals);
    const rClose = roundToDecimals(close, instrument.decimals);
    const rHigh = roundToDecimals(Math.max(bodyHigh + upperWick, rOpen, rClose), instrument.decimals);
    const rLow = roundToDecimals(Math.min(bodyLow - lowerWick, rOpen, rClose), instrument.decimals);

    const bodyRatio = Math.abs(rClose - rOpen) / Math.max(volStep, 1e-9);
    const volume = Math.round(profile.baseVolume * (0.7 + rng() * 0.65 + bodyRatio * 0.45));

    candles.push({
      time,
      open: rOpen,
      high: rHigh,
      low: rLow,
      close: rClose,
      volume,
    });

    price = rClose;
  }

  return candles;
}
