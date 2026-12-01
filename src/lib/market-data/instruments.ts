import type { Instrument, Timeframe } from '../../types/trading';

export const TIMEFRAMES: { value: Timeframe; label: string; seconds: number; providerInterval: string }[] = [
  { value: '1m', label: '1m', seconds: 60, providerInterval: '1min' },
  { value: '5m', label: '5m', seconds: 300, providerInterval: '5min' },
  { value: '15m', label: '15m', seconds: 900, providerInterval: '15min' },
  { value: '30m', label: '30m', seconds: 1800, providerInterval: '30min' },
  { value: '1h', label: '1h', seconds: 3600, providerInterval: '1h' },
  { value: '4h', label: '4h', seconds: 14400, providerInterval: '4h' },
  { value: '1d', label: '1d', seconds: 86400, providerInterval: '1day' },
];

export const INSTRUMENTS: Instrument[] = [
  {
    symbol: 'EUR/USD',
    displayName: 'EUR/USD',
    category: 'Forex',
    baseCurrency: 'EUR',
    quoteCurrency: 'USD',
    decimals: 5,
    pipSize: 0.0001,
    description: 'Euro / US Dollar CFD',
    providerSymbol: 'EUR/USD',
  },
  {
    symbol: 'GBP/USD',
    displayName: 'GBP/USD',
    category: 'Forex',
    baseCurrency: 'GBP',
    quoteCurrency: 'USD',
    decimals: 5,
    pipSize: 0.0001,
    description: 'British Pound / US Dollar CFD',
    providerSymbol: 'GBP/USD',
  },
  {
    symbol: 'USD/JPY',
    displayName: 'USD/JPY',
    category: 'Forex',
    baseCurrency: 'USD',
    quoteCurrency: 'JPY',
    decimals: 3,
    pipSize: 0.01,
    description: 'US Dollar / Japanese Yen CFD',
    providerSymbol: 'USD/JPY',
  },
  {
    symbol: 'XAU/USD',
    displayName: 'XAU/USD (Gold)',
    category: 'Commodities',
    baseCurrency: 'XAU',
    quoteCurrency: 'USD',
    decimals: 2,
    pipSize: 0.1,
    description: 'Spot Gold / US Dollar CFD',
    providerSymbol: 'XAU/USD',
  },
  {
    symbol: 'BTC/USD',
    displayName: 'BTC/USD',
    category: 'Crypto',
    baseCurrency: 'BTC',
    quoteCurrency: 'USD',
    decimals: 2,
    pipSize: 1,
    description: 'Bitcoin / US Dollar CFD',
    providerSymbol: 'BTC/USD',
  },
  {
    symbol: 'ETH/USD',
    displayName: 'ETH/USD',
    category: 'Crypto',
    baseCurrency: 'ETH',
    quoteCurrency: 'USD',
    decimals: 2,
    pipSize: 0.1,
    description: 'Ethereum / US Dollar CFD',
    providerSymbol: 'ETH/USD',
  },
  {
    symbol: 'US30',
    displayName: 'US30 (Dow Jones)',
    category: 'Indices',
    baseCurrency: 'US30',
    quoteCurrency: 'USD',
    decimals: 1,
    pipSize: 1,
    description: 'Dow Jones Industrial Average CFD',
    providerSymbol: 'DJI',
  },
  {
    symbol: 'NAS100',
    displayName: 'NAS100 (Nasdaq)',
    category: 'Indices',
    baseCurrency: 'NAS100',
    quoteCurrency: 'USD',
    decimals: 1,
    pipSize: 1,
    description: 'Nasdaq 100 Index CFD',
    providerSymbol: 'IXIC',
  },
  {
    symbol: 'AAPL',
    displayName: 'AAPL (Apple Inc.)',
    category: 'Stocks',
    baseCurrency: 'AAPL',
    quoteCurrency: 'USD',
    decimals: 2,
    pipSize: 0.01,
    description: 'Apple Inc. Equity CFD',
    providerSymbol: 'AAPL',
  },
  {
    symbol: 'TSLA',
    displayName: 'TSLA (Tesla Inc.)',
    category: 'Stocks',
    baseCurrency: 'TSLA',
    quoteCurrency: 'USD',
    decimals: 2,
    pipSize: 0.01,
    description: 'Tesla Inc. Equity CFD',
    providerSymbol: 'TSLA',
  },
];

export function findInstrument(symbol: string): Instrument | undefined {
  return INSTRUMENTS.find((item) => item.symbol === symbol);
}

export function isValidTimeframe(tf: string): tf is Timeframe {
  return TIMEFRAMES.some((item) => item.value === tf);
}

export function getTimeframeMeta(tf: Timeframe) {
  return TIMEFRAMES.find((item) => item.value === tf) ?? TIMEFRAMES[4];
}
