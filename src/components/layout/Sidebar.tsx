import {
  Activity,
  Bookmark,
  CandlestickChart as CandlestickIcon,
  History,
  LayoutDashboard,
  Settings,
  Zap,
} from 'lucide-react';
import type { ActivePage, DataMode } from '../../types/trading';

interface SidebarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  dataMode: DataMode;
  watchlistCount: number;
  historyCount: number;
}

const NAV_ITEMS: { id: ActivePage; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analyzer', label: 'Market Analyzer', icon: CandlestickIcon },
  { id: 'signals', label: 'AI Signal Analysis', icon: Zap },
  { id: 'watchlist', label: 'Watchlist', icon: Bookmark },
  { id: 'history', label: 'Signal History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activePage,
  onNavigate,
  dataMode,
  watchlistCount,
  historyCount,
}: SidebarProps) {
  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] min-h-screen">
      <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-[#1F2937]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#3B82F6] flex items-center justify-center text-white shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <span className="font-display font-semibold text-base tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Stockity AI Analyzer
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navigasi Utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          const count =
            item.id === 'watchlist'
              ? watchlistCount
              : item.id === 'history'
                ? historyCount
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-[#1F2937] text-xs space-y-1.5">
        <div className="text-slate-500 dark:text-slate-400 font-medium">
          Mode Data: {dataMode === 'LIVE' ? 'LIVE API' : 'DEMO MODE'}
        </div>
        <div className="text-slate-400 dark:text-slate-500 leading-relaxed">
          {dataMode === 'LIVE'
            ? 'Feed Twelve Data API (eksternal)'
            : 'Dataset historis statis (SIMULATED DATA)'}
        </div>
      </div>
    </aside>
  );
}
