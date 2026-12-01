import {
  Bookmark,
  CandlestickChart as CandlestickIcon,
  History,
  LayoutDashboard,
  Settings,
  Zap,
} from 'lucide-react';
import type { ActivePage } from '../../types/trading';

interface MobileNavProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
}

const MOBILE_ITEMS: { id: ActivePage; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'analyzer', label: 'Chart', icon: CandlestickIcon },
  { id: 'signals', label: 'Signal', icon: Zap },
  { id: 'watchlist', label: 'Watchlist', icon: Bookmark },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Set', icon: Settings },
];

export function MobileNav({ activePage, onNavigate }: MobileNavProps) {
  return (
    <nav
      aria-label="Navigasi Mobile"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 border-t border-slate-200 dark:border-[#1F2937] bg-white/95 dark:bg-[#111827]/95 backdrop-blur-sm flex items-center justify-around px-1"
    >
      {MOBILE_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activePage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] px-1.5 rounded-md transition-colors cursor-pointer ${
              isActive
                ? 'text-[#3B82F6]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="text-[11px] font-medium mt-0.5 whitespace-nowrap">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
