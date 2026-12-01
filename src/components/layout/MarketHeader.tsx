import { RefreshCw } from 'lucide-react';
import type {
  ActivePage,
  ConnectionStatus,
  DataMode,
  Instrument,
  Timeframe,
} from '../../types/trading';

interface MarketHeaderProps {
  activePage: ActivePage;
  instrument: Instrument;
  timeframe: Timeframe;
  currentPrice: number | null;
  change: number;
  changePercent: number;
  dataMode: DataMode;
  status: ConnectionStatus;
  lastUpdated: string | null;
  isLoading: boolean;
  onRefresh: () => void;
}

const PAGE_TITLES: Record<ActivePage, string> = {
  dashboard: 'Dashboard',
  analyzer: 'Market Analyzer',
  signals: 'AI Signal Analysis',
  watchlist: 'Watchlist',
  history: 'Signal History',
  settings: 'Settings',
};

export function MarketHeader({
  activePage,
  instrument,
  timeframe,
  currentPrice,
  change,
  changePercent,
  dataMode,
  status,
  lastUpdated,
  isLoading,
  onRefresh,
}: MarketHeaderProps) {
  const isPositive = change >= 0;
  const formattedTime = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '-';

  return (
    <header className="h-16 px-4 lg:px-6 border-b border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-4 min-w-0">
        <div className="min-w-0">
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            Stockity AI Analyzer · {PAGE_TITLES[activePage]}
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            <span className="font-display font-semibold text-sm sm:text-base text-slate-900 dark:text-white whitespace-nowrap">
              {instrument.symbol}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {timeframe} · {instrument.category}
            </span>
            {currentPrice !== null && (
              <span className="hidden sm:inline-flex items-center gap-2 font-mono text-sm">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {currentPrice.toFixed(instrument.decimals)}
                </span>
                <span className={isPositive ? 'text-[#16A34A]' : 'text-[#DC2626]'}>
                  {isPositive ? '+' : ''}
                  {change.toFixed(instrument.decimals)} ({isPositive ? '+' : ''}
                  {changePercent.toFixed(2)}%)
                </span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span
            className={
              status === 'ERROR'
                ? 'text-[#DC2626] font-medium'
                : dataMode === 'LIVE' && status === 'CONNECTED'
                  ? 'text-[#16A34A] font-medium'
                  : 'text-amber-600 dark:text-amber-400 font-medium'
            }
          >
            {dataMode === 'DEMO'
              ? 'SIMULATED DATA'
              : status === 'CONNECTED'
                ? 'LIVE CONNECTED'
                : status === 'ERROR'
                  ? 'LIVE ERROR'
                  : 'LIVE MODE'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">Update {formattedTime}</span>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#3B82F6] hover:bg-blue-600 disabled:opacity-60 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Perbarui Data</span>
        </button>
      </div>
    </header>
  );
}
