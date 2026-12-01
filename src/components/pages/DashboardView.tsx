import { ArrowUpRight, Bookmark, CandlestickChart, TrendingDown, TrendingUp } from 'lucide-react';
import type {
  ActivePage,
  Instrument,
  MarketDataResponse,
  SignalHistoryItem,
  TradingSignal,
} from '../../types/trading';

export interface InstrumentOverviewRow {
  instrument: Instrument;
  price: number;
  changePercent: number;
  signal: TradingSignal;
}

interface DashboardViewProps {
  activeMarket: MarketDataResponse | null;
  activeSignal: TradingSignal | null;
  overviews: InstrumentOverviewRow[];
  watchlistSymbols: string[];
  history: SignalHistoryItem[];
  onSelectInstrument: (symbol: string, navigateTo?: ActivePage) => void;
  onNavigate: (page: ActivePage) => void;
}

export function DashboardView({
  activeMarket,
  activeSignal,
  overviews,
  watchlistSymbols,
  history,
  onSelectInstrument,
  onNavigate,
}: DashboardViewProps) {
  const buyCount = overviews.filter((r) => r.signal.signal === 'BUY').length;
  const sellCount = overviews.filter((r) => r.signal.signal === 'SELL').length;
  const waitCount = overviews.filter((r) => r.signal.signal === 'WAIT').length;

  const watchlistRows = overviews.filter((r) => watchlistSymbols.includes(r.instrument.symbol));
  const recentHistory = history.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Top Overview & KPI Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Current Active Instrument */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Market Aktif · {activeMarket?.timeframe ?? '1h'}
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display font-semibold text-base text-slate-900 dark:text-white">
              {activeMarket?.instrument.symbol ?? 'EUR/USD'}
            </span>
            <span className="font-mono text-lg font-bold text-slate-900 dark:text-white">
              {activeMarket
                ? activeMarket.currentPrice.toFixed(activeMarket.instrument.decimals)
                : '-'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Tren: {activeSignal?.trend.direction ?? '-'}
            </span>
            {activeMarket && (
              <span
                className={`font-mono font-medium ${
                  activeMarket.change >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                }`}
              >
                {activeMarket.change >= 0 ? '+' : ''}
                {activeMarket.changePercent.toFixed(2)}%
              </span>
            )}
          </div>
        </div>

        {/* Latest Signal */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">Sinyal Terbaru</div>
          <div className="flex items-center justify-between">
            <span
              className={`font-display font-bold text-xl ${
                activeSignal?.signal === 'BUY'
                  ? 'text-[#16A34A]'
                  : activeSignal?.signal === 'SELL'
                    ? 'text-[#DC2626]'
                    : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {activeSignal?.signal ?? 'WAIT'}
            </span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              Skor {activeSignal?.confidenceScore ?? 0}/100
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {activeSignal?.candleConfirmation.pattern ?? 'Menunggu data'}
          </div>
        </div>

        {/* Signal Distribution Counts */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Distribusi Sinyal ({overviews.length} Instrumen)
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 font-mono">
            <div>
              <div className="text-[11px] font-sans text-slate-500 dark:text-slate-400">BUY</div>
              <div className="text-lg font-bold text-[#16A34A]">{buyCount}</div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-slate-500 dark:text-slate-400">SELL</div>
              <div className="text-lg font-bold text-[#DC2626]">{sellCount}</div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-slate-500 dark:text-slate-400">WAIT</div>
              <div className="text-lg font-bold text-amber-500">{waitCount}</div>
            </div>
          </div>
        </div>

        {/* Quick Action Card */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Workspace Analisis</div>
            <div className="text-sm font-medium text-slate-900 dark:text-white mt-1">
              Buka chart candlestick dan konfirmasi indikator teknikal
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analyzer')}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#3B82F6] hover:bg-blue-600 text-white transition-colors cursor-pointer"
          >
            <CandlestickChart className="w-4 h-4" />
            <span>Buka Market Analyzer</span>
          </button>
        </div>
      </div>

      {/* Market Overview Table + Watchlist / Recent Analysis */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Market Overview */}
        <section className="xl:col-span-2 rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 dark:border-[#1F2937] flex items-center justify-between">
            <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              Market Overview (Katalog CFD)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('signals')}
              className="text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
            >
              Lihat Semua Sinyal
            </button>
          </div>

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
                {overviews.map((row) => (
                  <tr
                    key={row.instrument.symbol}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {row.instrument.symbol}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {row.instrument.category}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-900 dark:text-white">
                      {row.price.toFixed(row.instrument.decimals)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono ${
                        row.changePercent >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {row.changePercent >= 0 ? '+' : ''}
                      {row.changePercent.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                        {row.signal.trend.direction === 'BULLISH' ? (
                          <TrendingUp className="w-3.5 h-3.5 text-[#16A34A]" />
                        ) : row.signal.trend.direction === 'BEARISH' ? (
                          <TrendingDown className="w-3.5 h-3.5 text-[#DC2626]" />
                        ) : null}
                        <span>{row.signal.trend.direction}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono font-semibold">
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
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectInstrument(row.instrument.symbol, 'analyzer')}
                        className="inline-flex items-center gap-1 text-[#3B82F6] hover:underline font-medium cursor-pointer"
                      >
                        <span>Analisis</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Watchlist & Recent Analysis */}
        <div className="space-y-6">
          {/* Watchlist */}
          <section className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-[#1F2937] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[#3B82F6]" />
                <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  Watchlist
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('watchlist')}
                className="text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
              >
                Kelola
              </button>
            </div>
            {watchlistRows.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                Belum ada instrumen di Watchlist.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-[#1F2937]">
                {watchlistRows.map((row) => (
                  <button
                    key={row.instrument.symbol}
                    type="button"
                    onClick={() => onSelectInstrument(row.instrument.symbol, 'analyzer')}
                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {row.instrument.symbol}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {row.signal.trend.direction}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {row.price.toFixed(row.instrument.decimals)}
                      </div>
                      <div
                        className={`text-[11px] font-semibold ${
                          row.signal.signal === 'BUY'
                            ? 'text-[#16A34A]'
                            : row.signal.signal === 'SELL'
                              ? 'text-[#DC2626]'
                              : 'text-amber-500'
                        }`}
                      >
                        {row.signal.signal}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Recent Analysis */}
          <section className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-[#1F2937] flex items-center justify-between">
              <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Recent Analysis
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
              >
                Histori
              </button>
            </div>
            {recentHistory.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                Belum ada histori analisis yang disimpan. Buka Market Analyzer untuk menyimpan sinyal.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-[#1F2937]">
                {recentHistory.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-medium text-slate-900 dark:text-white">
                        {item.symbol} · {item.timeframe}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {new Date(item.analyzedAt).toLocaleString('id-ID')}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div
                        className={`font-semibold ${
                          item.signal === 'BUY'
                            ? 'text-[#16A34A]'
                            : item.signal === 'SELL'
                              ? 'text-[#DC2626]'
                              : 'text-amber-500'
                        }`}
                      >
                        {item.signal}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
