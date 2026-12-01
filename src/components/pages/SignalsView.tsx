import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type {
  AIExplanation,
  Instrument,
  RiskConfig,
  SignalType,
  TradingSignal,
} from '../../types/trading';
import { SignalPanel } from '../signals/SignalPanel';
import type { InstrumentOverviewRow } from './DashboardView';

interface SignalsViewProps {
  overviews: InstrumentOverviewRow[];
  activeInstrument: Instrument;
  activeSignal: TradingSignal | null;
  riskConfig: RiskConfig;
  isSavedInHistory: boolean;
  aiExplanation: AIExplanation | null;
  aiLoading: boolean;
  openAiConfigured: boolean;
  onSelectInstrument: (symbol: string) => void;
  onOpenInAnalyzer: (symbol: string) => void;
  onUpdateRiskConfig: (next: RiskConfig) => void;
  onSaveToHistory: (signal: TradingSignal) => void;
  onRequestAI: () => void;
}

export function SignalsView({
  overviews,
  activeInstrument,
  activeSignal,
  riskConfig,
  isSavedInHistory,
  aiExplanation,
  aiLoading,
  openAiConfigured,
  onSelectInstrument,
  onOpenInAnalyzer,
  onUpdateRiskConfig,
  onSaveToHistory,
  onRequestAI,
}: SignalsViewProps) {
  const [filter, setFilter] = useState<'ALL' | SignalType>('ALL');

  const filtered = overviews.filter((row) =>
    filter === 'ALL' ? true : row.signal.signal === filter
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Scanner Table */}
      <section className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              Pemindai Sinyal CFD
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evaluasi seluruh instrumen menggunakan Technical Analysis Engine
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#080B12]">
            {(['ALL', 'BUY', 'SELL', 'WAIT'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  filter === tab
                    ? 'bg-white dark:bg-[#1F2937] text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-[#1F2937]">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Tidak ada instrumen dengan sinyal {filter} pada timeframe ini.
            </div>
          ) : (
            filtered.map((row) => {
              const s = row.signal;
              const d = row.instrument.decimals;
              const isSelected = row.instrument.symbol === activeInstrument.symbol;

              return (
                <div
                  key={row.instrument.symbol}
                  onClick={() => onSelectInstrument(row.instrument.symbol)}
                  className={`p-4 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#3B82F6]/5 dark:bg-[#3B82F6]/10'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
                          s.signal === 'BUY'
                            ? 'text-[#16A34A] border-[#16A34A]/30 bg-[#16A34A]/10'
                            : s.signal === 'SELL'
                              ? 'text-[#DC2626] border-[#DC2626]/30 bg-[#DC2626]/10'
                              : 'text-amber-500 border-amber-500/30 bg-amber-500/10'
                        }`}
                      >
                        {s.signal}
                      </span>
                      <div>
                        <div className="font-semibold text-sm text-slate-900 dark:text-white">
                          {row.instrument.symbol}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {s.trend.direction} · {s.candleConfirmation.pattern}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right font-mono text-xs">
                        <div className="text-slate-900 dark:text-white font-semibold">
                          Skor {s.confidenceScore}/100
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {s.riskReward1 ? `R:R 1:${s.riskReward1}` : 'Menunggu konfirmasi'}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenInAnalyzer(row.instrument.symbol);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
                      >
                        <span>Chart</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {s.signal !== 'WAIT' && s.entryPrice !== null && (
                    <div className="mt-3 grid grid-cols-4 gap-2 font-mono text-[11px] pt-2.5 border-t border-slate-100 dark:border-[#1F2937]/70">
                      <div>
                        <span className="text-slate-400 block font-sans">Entry</span>
                        <span className="text-[#3B82F6]">{s.entryPrice.toFixed(d)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-sans">SL</span>
                        <span className="text-[#DC2626]">{s.stopLoss?.toFixed(d)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-sans">TP1</span>
                        <span className="text-[#16A34A]">{s.takeProfit1?.toFixed(d)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-sans">TP2</span>
                        <span className="text-[#16A34A]">{s.takeProfit2?.toFixed(d)}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Active Signal Deep Dive */}
      <div className="xl:col-span-5">
        {activeSignal ? (
          <SignalPanel
            signal={activeSignal}
            instrument={activeInstrument}
            riskConfig={riskConfig}
            onUpdateRiskConfig={onUpdateRiskConfig}
            onSaveToHistory={onSaveToHistory}
            isSavedInHistory={isSavedInHistory}
            aiExplanation={aiExplanation}
            aiLoading={aiLoading}
            openAiConfigured={openAiConfigured}
            onRequestAI={onRequestAI}
          />
        ) : null}
      </div>
    </div>
  );
}
