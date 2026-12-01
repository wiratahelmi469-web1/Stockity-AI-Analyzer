import type { AppSettings, SignalHistoryItem } from '../../types/trading';
import { DEFAULT_RISK_CONFIG } from '../analysis/engine';

const WATCHLIST_KEY = 'stockity_analyzer_watchlist_v1';
const HISTORY_KEY = 'stockity_analyzer_history_v1';
const SETTINGS_KEY = 'stockity_analyzer_settings_v1';

const DEFAULT_WATCHLIST = ['EUR/USD', 'XAU/USD', 'BTC/USD', 'GBP/USD', 'NAS100'];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  defaultTimeframe: '1h',
  dataMode: 'DEMO',
  riskConfig: DEFAULT_RISK_CONFIG,
};

export function loadWatchlist(): string[] {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    if (!raw) return DEFAULT_WATCHLIST;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
      return parsed;
    }
    return DEFAULT_WATCHLIST;
  } catch {
    return DEFAULT_WATCHLIST;
  }
}

export function saveWatchlist(symbols: string[]): void {
  try {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(symbols));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function loadSignalHistory(): SignalHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SignalHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveSignalHistory(items: SignalHistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      defaultTimeframe: parsed.defaultTimeframe ?? '1h',
      dataMode: parsed.dataMode === 'LIVE' ? 'LIVE' : 'DEMO',
      riskConfig: {
        accountBalance: Number(parsed.riskConfig?.accountBalance) || DEFAULT_RISK_CONFIG.accountBalance,
        riskPercent: Number(parsed.riskConfig?.riskPercent) || DEFAULT_RISK_CONFIG.riskPercent,
        atrSlMultiplier: Number(parsed.riskConfig?.atrSlMultiplier) || DEFAULT_RISK_CONFIG.atrSlMultiplier,
        minRiskReward: Number(parsed.riskConfig?.minRiskReward) || DEFAULT_RISK_CONFIG.minRiskReward,
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues safely
  }
}
