import { ArrowUpRight, BookmarkMinus, Plus } from 'lucide-react';
import { INSTRUMENTS } from '../../lib/market-data/instruments';
import type { InstrumentOverviewRow } from './DashboardView';

interface WatchlistViewProps {
  watchlistSymbols: string[];
  overviews: InstrumentOverviewRow[];
  onToggleWatchlist: (symbol: string) => void;
  onOpenInAnalyzer: (symbol: string) => void;
}

export function WatchlistView({
  watchlistSymbols,
  overviews,
  onToggleWatchlist,
  onOpenInAnalyzer,
}: WatchlistViewProps) {
  const savedRows = overviews.filter((row) => watchlistSymbols.includes(row.instrument.symbol));
  const availableToAdd = INSTRUMENTS.filter((i) => !watchlistSymbols.includes(i.symbol));

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              Watchlist Instrumen Favorit
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Disimpan lokal di browser (localStorage). Klik instrumen untuk membuka analyzer.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {savedRows.length} / {INSTRUMENTS.length} instrumen
          </span>
        </div>

        {savedRows.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Watchlist Anda kosong. Tambahkan instrumen CFD dari daftar di bawah.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-[#1F2937] text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Instrumen</th>
                  <th className="py-2.5 px-4 font-medium text-right">Harga</th>
                  <th className="py-2.5 px-4 font-medium text-right">Perubahan</th>
                  <th className="py-2.5 px-4 font-medium">Tren</th>
                  <th className="py-2.5 px-4 font-medium">Sinyal</th>
                  <th className="py-2.5 px-4 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#1F2937]">
                {savedRows.map((row) => (
                  <tr
                    key={row.instrument.symbol}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {row.instrument.displayName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {row.instrument.category}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-900 dark:text-white">
                      {row.price.toFixed(row.instrument.decimals)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono ${
                        row.changePercent >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {row.changePercent >= 0 ? '+' : ''}
                      {row.changePercent.toFixed(2)}%
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      {row.signal.trend.direction}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold">
                      <span
                        className={
                          row.signal.signal === 'BUY'
                            ? 'text-[#16A34A]'
                            : row.signal.signal === 'SELL'
                              ? 'text-[#DC2626]'
                              : 'text-amber-500'
                        }
                      >
                        {row.signal.signal} ({row.signal.confidenceScore})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenInAnalyzer(row.instrument.symbol)}
                          className="inline-flex items-center gap-1 text-[#3B82F6] hover:underline font-medium cursor-pointer"
                        >
                          <span>Buka Chart</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleWatchlist(row.instrument.symbol)}
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-[#DC2626] cursor-pointer"
                          title="Hapus dari Watchlist"
                        >
                          <BookmarkMinus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add More Instruments */}
      {availableToAdd.length > 0 && (
        <section className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] p-4 space-y-3">
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Tambahkan ke Watchlist
          </h3>
          <div className="flex flex-wrap gap-2">
            {availableToAdd.map((inst) => (
              <button
                key={inst.symbol}
                type="button"
                onClick={() => onToggleWatchlist(inst.symbol)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] hover:border-[#3B82F6] text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>{inst.displayName}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
