export type Timeframe = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d';

export type MarketCategory = 'Forex' | 'Crypto' | 'Commodities' | 'Indices' | 'Stocks';

export type DataMode = 'DEMO' | 'LIVE';

export type ConnectionStatus = 'CONNECTED' | 'SIMULATED' | 'NOT_CONFIGURED' | 'ERROR' | 'LOADING';

export interface Instrument {
  symbol: string;
  displayName: string;
  category: MarketCategory;
  baseCurrency: string;
  quoteCurrency: string;
  decimals: number;
  pipSize: number;
  description: string;
  providerSymbol: string;
}

export interface Candle {
  /** Unix timestamp in seconds (UTC), required by TradingView Lightweight Charts */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketDataResponse {
  instrument: Instrument;
  timeframe: Timeframe;
  mode: DataMode;
  provider: string;
  status: ConnectionStatus;
  lastUpdated: string;
  candles: Candle[];
  currentPrice: number;
  previousClose: number;
  change: number;
  changePercent: number;
  isSimulated: boolean;
  disclaimer: string;
  error?: string;
}

export interface BollingerPoint {
  upper: number | null;
  middle: number | null;
  lower: number | null;
  bandwidth: number | null;
}

export interface MACDSeries {
  macdLine: (number | null)[];
  signalLine: (number | null)[];
  histogram: (number | null)[];
}

export interface BollingerSeries {
  upper: (number | null)[];
  middle: (number | null)[];
  lower: (number | null)[];
  bandwidth: (number | null)[];
}

export interface IndicatorSnapshot {
  ema20: number | null;
  ema50: number | null;
  ema200: number | null;
  rsi14: number | null;
  macd: {
    macd: number | null;
    signal: number | null;
    histogram: number | null;
    prevHistogram: number | null;
  };
  bollingerBands: BollingerPoint;
  atr14: number | null;
}

export interface IndicatorSeriesBundle {
  ema20: (number | null)[];
  ema50: (number | null)[];
  ema200: (number | null)[];
  rsi14: (number | null)[];
  macd: MACDSeries;
  bollingerBands: BollingerSeries;
  atr14: (number | null)[];
}

export type TrendDirection = 'BULLISH' | 'BEARISH' | 'SIDEWAYS';
export type TrendStrength = 'STRONG' | 'MODERATE' | 'WEAK';

export interface TrendAnalysis {
  direction: TrendDirection;
  strength: TrendStrength;
  emaAlignment: string;
  structure: string;
}

export interface SupportResistanceResult {
  supports: number[];
  resistances: number[];
  nearestSupport: number | null;
  nearestResistance: number | null;
}

export interface CandleConfirmation {
  detected: boolean;
  pattern: string;
  bias: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  description: string;
}

export interface RiskConfig {
  accountBalance: number;
  riskPercent: number;
  atrSlMultiplier: number;
  minRiskReward: number;
}

export type SignalType = 'BUY' | 'SELL' | 'WAIT';

export interface TradingSignal {
  id: string;
  symbol: string;
  timeframe: Timeframe;
  signal: SignalType;
  entryPrice: number | null;
  entryZone: [number, number] | null;
  stopLoss: number | null;
  takeProfit1: number | null;
  takeProfit2: number | null;
  riskReward1: number | null;
  riskReward2: number | null;
  positionSizeUnits: number | null;
  confidenceScore: number;
  analyzedAt: string;
  candleTimestamp: number;
  dataMode: DataMode;
  isSimulated: boolean;
  reasons: string[];
  warnings: string[];
  invalidationConditions: string[];
  trend: TrendAnalysis;
  supportResistance: SupportResistanceResult;
  candleConfirmation: CandleConfirmation;
  indicators: IndicatorSnapshot;
}

export interface AnalysisBundle {
  signal: TradingSignal;
  series: IndicatorSeriesBundle;
}

export interface AIExplanation {
  configured: boolean;
  status: 'READY' | 'NOT_CONFIGURED' | 'ERROR';
  model?: string;
  marketCondition: string;
  signalRationale: string;
  indicatorSummary: string;
  riskNotes: string;
  bullishScenario: string;
  bearishScenario: string;
  generatedAt: string;
  error?: string;
}

export type SignalOutcomeStatus =
  | 'OPEN'
  | 'TP1_HIT'
  | 'TP2_HIT'
  | 'SL_HIT'
  | 'INVALIDATED'
  | 'WAIT_LOG';

export interface SignalHistoryItem extends TradingSignal {
  status: SignalOutcomeStatus;
  evaluatedAt?: string;
  evaluationNote?: string;
}

export interface BackendProviderStatus {
  marketProviderConfigured: boolean;
  marketProviderName: string;
  openAiConfigured: boolean;
  openAiModel: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  defaultTimeframe: Timeframe;
  dataMode: DataMode;
  riskConfig: RiskConfig;
}

export type ActivePage =
  | 'dashboard'
  | 'analyzer'
  | 'signals'
  | 'watchlist'
  | 'history'
  | 'settings';
