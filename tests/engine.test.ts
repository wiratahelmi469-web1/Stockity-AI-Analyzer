import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_RISK_CONFIG,
  detectSupportResistance,
  detectTrend,
  evaluateSignalOutcome,
  generateSignal,
} from '../src/lib/analysis/engine';
import {
  calculateATR,
  calculateBollingerBands,
  calculateEMA,
  calculateMACD,
  calculateRSI,
  calculateSMA,
  validateCandles,
} from '../src/lib/indicators';
import { getDemoCandles } from '../src/lib/market-data/demoDataset';

test('calculateSMA computes exact arithmetic rolling averages', () => {
  const sma = calculateSMA([10, 20, 30, 40, 50], 3);
  assert.deepEqual(sma, [null, null, 20, 30, 40]);
});

test('calculateEMA seeds with SMA and applies exponential smoothing', () => {
  const ema = calculateEMA([10, 12, 14, 16, 18], 3);
  assert.equal(ema[0], null);
  assert.equal(ema[1], null);
  assert.equal(ema[2], 12); // (10+12+14)/3
  // k = 2/(3+1) = 0.5 -> (16 - 12)*0.5 + 12 = 14
  assert.equal(ema[3], 14);
  // (18 - 14)*0.5 + 14 = 16
  assert.equal(ema[4], 16);
});

test('calculateRSI stays bounded [0, 100] and reflects strong uptrend vs downtrend', () => {
  const upCloses = Array.from({ length: 30 }, (_, i) => 100 + i * 2);
  const downCloses = Array.from({ length: 30 }, (_, i) => 200 - i * 2);

  const rsiUp = calculateRSI(upCloses, 14);
  const rsiDown = calculateRSI(downCloses, 14);

  assert.equal(rsiUp[14], 100);
  assert.equal(rsiDown[14], 0);
  assert.ok((rsiUp[29] ?? 0) > 70);
  assert.ok((rsiDown[29] ?? 100) < 30);
});

test('calculateMACD produces macdLine - signalLine === histogram', () => {
  const candles = getDemoCandles('EUR/USD', '1h', 260);
  const closes = candles.map((c) => c.close);
  const macd = calculateMACD(closes, 12, 26, 9);

  const idx = closes.length - 1;
  assert.notEqual(macd.macdLine[idx], null);
  assert.notEqual(macd.signalLine[idx], null);
  assert.notEqual(macd.histogram[idx], null);

  const diff = (macd.macdLine[idx] as number) - (macd.signalLine[idx] as number);
  assert.ok(Math.abs(diff - (macd.histogram[idx] as number)) < 1e-10);
});

test('calculateBollingerBands maintains upper >= middle >= lower', () => {
  const candles = getDemoCandles('XAU/USD', '1h', 260);
  const closes = candles.map((c) => c.close);
  const bb = calculateBollingerBands(closes, 20, 2);

  for (let i = 19; i < closes.length; i++) {
    assert.ok((bb.upper[i] as number) >= (bb.middle[i] as number));
    assert.ok((bb.middle[i] as number) >= (bb.lower[i] as number));
    assert.ok((bb.bandwidth[i] as number) >= 0);
  }
});

test('calculateATR computes positive Wilder smoothed range', () => {
  const candles = getDemoCandles('BTC/USD', '4h', 260);
  const atr = calculateATR(candles, 14);
  assert.equal(atr[12], null);
  assert.ok((atr[13] ?? 0) > 0);
  assert.ok((atr[candles.length - 1] ?? 0) > 0);
});

test('validateCandles rejects non-ascending timestamps and passes demo datasets', () => {
  const validCandles = getDemoCandles('EUR/USD', '15m', 260);
  assert.equal(validateCandles(validCandles).valid, true);

  const broken = [...validCandles];
  broken[10] = { ...broken[10], time: broken[9].time };
  assert.equal(validateCandles(broken).valid, false);
});

test('generateSignal returns WAIT when dataset is below 205 candles', () => {
  const shortCandles = getDemoCandles('EUR/USD', '1h', 120);
  const signal = generateSignal(shortCandles, 'EUR/USD', '1h', 'DEMO', true, DEFAULT_RISK_CONFIG);
  assert.equal(signal.signal, 'WAIT');
  assert.equal(signal.entryPrice, null);
  assert.equal(signal.stopLoss, null);
});

test('generateSignal produces valid BUY, SELL, or WAIT invariants across instruments', () => {
  const instruments = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'XAU/USD', 'BTC/USD'];

  for (const sym of instruments) {
    const candles = getDemoCandles(sym, '1h', 260);
    const closes = candles.map((c) => c.close);
    const ema20 = calculateEMA(closes, 20);
    const ema50 = calculateEMA(closes, 50);
    const ema200 = calculateEMA(closes, 200);
    const trend = detectTrend(candles, ema20, ema50, ema200);
    assert.ok(['BULLISH', 'BEARISH', 'SIDEWAYS'].includes(trend.direction));

    const atr = calculateATR(candles, 14);
    const sr = detectSupportResistance(candles, atr[atr.length - 1]);
    const currentClose = candles[candles.length - 1].close;
    for (const s of sr.supports) assert.ok(s < currentClose);
    for (const r of sr.resistances) assert.ok(r > currentClose);

    const signal = generateSignal(candles, sym, '1h', 'DEMO', true, DEFAULT_RISK_CONFIG);
    assert.ok(['BUY', 'SELL', 'WAIT'].includes(signal.signal));
    assert.ok(signal.reasons.length > 0);

    if (signal.signal === 'BUY') {
      assert.ok(signal.entryPrice !== null && signal.stopLoss !== null);
      assert.ok(signal.takeProfit1 !== null && signal.takeProfit2 !== null);
      assert.ok(signal.takeProfit2! > signal.takeProfit1!);
      assert.ok(signal.takeProfit1! > signal.entryPrice!);
      assert.ok(signal.entryPrice! > signal.stopLoss!);
      assert.ok((signal.riskReward1 ?? 0) >= 1.0);
    } else if (signal.signal === 'SELL') {
      assert.ok(signal.entryPrice !== null && signal.stopLoss !== null);
      assert.ok(signal.takeProfit1 !== null && signal.takeProfit2 !== null);
      assert.ok(signal.takeProfit2! < signal.takeProfit1!);
      assert.ok(signal.takeProfit1! < signal.entryPrice!);
      assert.ok(signal.entryPrice! < signal.stopLoss!);
      assert.ok((signal.riskReward1 ?? 0) >= 1.0);
    }
  }
});

test('evaluateSignalOutcome detects TP1, TP2, and SL hits accurately', () => {
  const candles = getDemoCandles('EUR/USD', '1h', 260);
  const base = generateSignal(candles, 'EUR/USD', '1h', 'DEMO', true, DEFAULT_RISK_CONFIG);

  const syntheticBuy = {
    ...base,
    signal: 'BUY' as const,
    entryPrice: 1.1000,
    stopLoss: 1.0950,
    takeProfit1: 1.1100,
    takeProfit2: 1.1200,
  };

  assert.equal(evaluateSignalOutcome(syntheticBuy, 1.0940).status, 'SL_HIT');
  assert.equal(evaluateSignalOutcome(syntheticBuy, 1.1050).status, 'OPEN');
  assert.equal(evaluateSignalOutcome(syntheticBuy, 1.1110).status, 'TP1_HIT');
  assert.equal(evaluateSignalOutcome(syntheticBuy, 1.1210).status, 'TP2_HIT');
});
