import { useState } from 'react';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { INSTRUMENTS, findInstrument } from '../../lib/market-data/instruments';
import type { SignalHistoryItem, SignalType } from '../../types/trading';

interface HistoryViewProps {
  history: SignalHistoryItem[];
  onEvaluateItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onClearHistory: () => void;
}

export function HistoryView({
  history,
  onEvaluateItem,
  onDeleteItem,
  onClearHistory,
}: HistoryViewProps) {
  const [symbolFilter, setSymbolFilter] = useState<string>('ALL');
  const [signalFilter, setSignalFilter] = useState<'ALL' | SignalType>('ALL');

  const filtered = history.filter((item) => {
    const matchSym = symbolFilter === 'ALL' || item.symbol === symbolFilter;
    const matchSig = signalFilter === 'ALL' || item.signal === signalFilter;
    return matchSym && matchSig;
  });

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Signal History
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Penyimpanan lokal browser (MVP tanpa database). Histori hanya tersimpan di perangkat
            ini dan dapat dievaluasi terhadap harga pasar terbaru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter Instrumen"
            value={symbolFilter}
            onChange={(e) => setSymbolFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] text-xs text-slate-900 dark:text-white"
          >
            <option value="ALL">Semua Instrumen</option>
            {INSTRUMENTS.map((i) => (
              <option key={i.symbol} value={i.symbol}>
                {i.symbol}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Jenis Sinyal"
            value={signalFilter}
            onChange={(e) => setSignalFilter(e.target.value as 'ALL' | SignalType)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] text-xs text-slate-900 dark:text-white"
          >
            <option value="ALL">Semua Sinyal</option>
            <option value="BUY">BUY</option>
            <option value="SELL">SELL</option>
            <option value="WAIT">WAIT</option>
          </select>

          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] hover:border-[#DC2626] text-xs text-slate-600 dark:text-slate-300 hover:text-[#DC2626] transition-colors cursor-pointer"
            >
              Bersihkan Histori
            </button>
          )}
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Belum ada histori sinyal yang cocok dengan filter. Simpan sinyal dari halaman Market
            Analyzer untuk mulai melacak evaluasi hasil.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-[#1F2937] text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Waktu</th>
                  <th className="py-2.5 px-4 font-medium">Instrumen</th>
                  <th className="py-2.5 px-4 font-medium">Sinyal</th>
                  <th className="py-2.5 px-4 font-medium text-right">Entry</th>
                  <th className="py-2.5 px-4 font-medium text-right">SL</th>
                  <th className="py-2.5 px-4 font-medium text-right">TP1</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#1F2937]">
                {filtered.map((item) => {
                  const inst = findInstrument(item.symbol);
                  const d = inst?.decimals ?? 4;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(item.analyzedAt).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {item.symbol}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.timeframe} · {item.dataMode}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold">
                        <span
                          className={
                            item.signal === 'BUY'
                              ? 'text-[#16A34A]'
                              : item.signal === 'SELL'
                                ? 'text-[#DC2626]'
                                : 'text-amber-500'
                          }
                        >
                          {item.signal} ({item.confidenceScore})
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-900 dark:text-white">
                        {item.entryPrice !== null ? item.entryPrice.toFixed(d) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#DC2626]">
                        {item.stopLoss !== null ? item.stopLoss.toFixed(d) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#16A34A]">
                        {item.takeProfit1 !== null ? item.takeProfit1.toFixed(d) : '-'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono font-semibold text-slate-900 dark:text-white">
                          {item.status}
                        </div>
                        {item.evaluationNote && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs truncate">
                            {item.evaluationNote}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onEvaluateItem(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-[#1F2937] hover:border-[#3B82F6] text-[11px] font-medium text-[#3B82F6] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Evaluasi</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item.id)}
                            className="p-1 text-slate-400 hover:text-[#DC2626] cursor-pointer"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
