import { useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Bot,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  AIExplanation,
  Instrument,
  RiskConfig,
  TradingSignal,
} from '../../types/trading';

interface SignalPanelProps {
  signal: TradingSignal;
  instrument: Instrument;
  riskConfig: RiskConfig;
  onUpdateRiskConfig: (next: RiskConfig) => void;
  onSaveToHistory: (signal: TradingSignal) => void;
  isSavedInHistory: boolean;
  aiExplanation: AIExplanation | null;
  aiLoading: boolean;
  openAiConfigured: boolean;
  onRequestAI: () => void;
}

export function SignalPanel({
  signal,
  instrument,
  riskConfig,
  onUpdateRiskConfig,
  onSaveToHistory,
  isSavedInHistory,
  aiExplanation,
  aiLoading,
  openAiConfigured,
  onRequestAI,
}: SignalPanelProps) {
  const [showRiskControls, setShowRiskControls] = useState(false);
  const d = instrument.decimals;

  const isBuy = signal.signal === 'BUY';
  const isSell = signal.signal === 'SELL';
  const signalColorClass = isBuy
    ? 'text-[#16A34A] border-[#16A34A]/30 bg-[#16A34A]/10'
    : isSell
      ? 'text-[#DC2626] border-[#DC2626]/30 bg-[#DC2626]/10'
      : 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10';

  const analyzedTimeFormatted = new Date(signal.analyzedAt).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <section className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
      {/* Header Decision */}
      <div className="p-4 border-b border-slate-200 dark:border-[#1F2937] space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Keputusan Sinyal · {signal.timeframe}
            </div>
            <div className="mt-1 flex items-center gap-3">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-md border font-display font-bold text-lg tracking-tight ${signalColorClass}`}
              >
                {signal.signal}
              </span>
              <div>
                <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                  Skor Konfirmasi: {signal.confidenceScore}/100
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Kualitas konfirmasi teknikal, bukan jaminan profit
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowRiskControls((v) => !v)}
            className="p-2 rounded-lg border border-slate-200 dark:border-[#1F2937] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Konfigurasi Risiko"
            aria-label="Konfigurasi Risiko"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>Analisis: {analyzedTimeFormatted}</span>
          <span aria-hidden="true">·</span>
          <span>{signal.isSimulated ? 'SIMULATED DATA' : 'LIVE API'}</span>
        </div>

        {/* Risk Configurator Drawer */}
        {showRiskControls && (
          <div className="pt-3 border-t border-slate-200 dark:border-[#1F2937] grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 block">Modal (USD)</span>
              <input
                type="number"
                min={10}
                step={50}
                value={riskConfig.accountBalance}
                onChange={(e) =>
                  onUpdateRiskConfig({
                    ...riskConfig,
                    accountBalance: Math.max(10, Number(e.target.value) || 100),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] font-mono text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 block">Risiko / Trade (%)</span>
              <input
                type="number"
                min={0.2}
                max={10}
                step={0.1}
                value={riskConfig.riskPercent}
                onChange={(e) =>
                  onUpdateRiskConfig({
                    ...riskConfig,
                    riskPercent: Math.max(0.1, Math.min(10, Number(e.target.value) || 1)),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] font-mono text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 block">SL ATR Multiplier</span>
              <input
                type="number"
                min={0.8}
                max={3.5}
                step={0.1}
                value={riskConfig.atrSlMultiplier}
                onChange={(e) =>
                  onUpdateRiskConfig({
                    ...riskConfig,
                    atrSlMultiplier: Math.max(0.8, Math.min(3.5, Number(e.target.value) || 1.5)),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] font-mono text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400 block">Min Risk:Reward</span>
              <input
                type="number"
                min={1.1}
                max={4.0}
                step={0.1}
                value={riskConfig.minRiskReward}
                onChange={(e) =>
                  onUpdateRiskConfig({
                    ...riskConfig,
                    minRiskReward: Math.max(1.1, Math.min(4.0, Number(e.target.value) || 1.5)),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] font-mono text-slate-900 dark:text-white"
              />
            </label>
          </div>
        )}
      </div>

      {/* Price Levels Matrix */}
      <div className="p-4 border-b border-slate-200 dark:border-[#1F2937]">
        {signal.signal === 'WAIT' ? (
          <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Tidak ada Entry Price, Stop Loss, atau Take Profit yang diterbitkan karena kondisi saat
            ini berstatus <strong>WAIT</strong>. Tunggu konfirmasi struktur sebelum membuka posisi.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-2.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B101B]">
              <div className="font-sans text-slate-500 dark:text-slate-400">Entry Price</div>
              <div className="text-sm font-semibold text-[#3B82F6] mt-0.5">
                {signal.entryPrice?.toFixed(d)}
              </div>
              {signal.entryZone && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Zone: {signal.entryZone[0].toFixed(d)} - {signal.entryZone[1].toFixed(d)}
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B101B]">
              <div className="font-sans text-slate-500 dark:text-slate-400">Stop Loss</div>
              <div className="text-sm font-semibold text-[#DC2626] mt-0.5">
                {signal.stopLoss?.toFixed(d)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Risiko: {riskConfig.riskPercent}% ($
                {((riskConfig.accountBalance * riskConfig.riskPercent) / 100).toFixed(2)})
              </div>
            </div>

            <div className="p-2.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B101B]">
              <div className="font-sans text-slate-500 dark:text-slate-400">Take Profit 1</div>
              <div className="text-sm font-semibold text-[#16A34A] mt-0.5">
                {signal.takeProfit1?.toFixed(d)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                R:R 1 : {signal.riskReward1 ?? '-'}
              </div>
            </div>

            <div className="p-2.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B101B]">
              <div className="font-sans text-slate-500 dark:text-slate-400">Take Profit 2</div>
              <div className="text-sm font-semibold text-[#16A34A] mt-0.5">
                {signal.takeProfit2?.toFixed(d)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                R:R 1 : {signal.riskReward2 ?? '-'}
              </div>
            </div>

            {signal.positionSizeUnits !== null && (
              <div className="col-span-2 flex items-center justify-between px-2.5 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B101B]">
                <span className="font-sans text-slate-500 dark:text-slate-400">
                  Estimasi Ukuran Posisi
                </span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {signal.positionSizeUnits.toLocaleString('id-ID')} unit
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reasons & Invalidation */}
      <div className="p-4 border-b border-slate-200 dark:border-[#1F2937] space-y-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-900 dark:text-white">
            Alasan Teknikal
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            {signal.reasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#3B82F6] shrink-0 mt-0.5" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        {signal.warnings.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              Catatan Peringatan
            </div>
            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              {signal.warnings.map((w, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-900 dark:text-white">
            Kondisi Pembatalan Sinyal
          </div>
          <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
            {signal.invalidationConditions.map((cond, idx) => (
              <li key={idx}>{cond}</li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          onClick={() => onSaveToHistory(signal)}
          disabled={isSavedInHistory}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-[#3B82F6] hover:bg-blue-600 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition-colors cursor-pointer"
        >
          <BookmarkCheck className="w-4 h-4" />
          <span>
            {isSavedInHistory ? 'Tersimpan di Signal History' : 'Simpan Analisis ke History'}
          </span>
        </button>
      </div>

      {/* Optional AI Narrative Section */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-[#3B82F6]" />
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              Penjelasan AI Opsional
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {openAiConfigured ? 'OPENAI READY' : 'NOT CONFIGURED'}
          </span>
        </div>

        {!aiExplanation ? (
          <button
            type="button"
            onClick={onRequestAI}
            disabled={aiLoading}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] hover:bg-slate-50 dark:hover:bg-slate-800/70 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            {aiLoading
              ? 'Menyusun ringkasan analisis...'
              : openAiConfigured
                ? 'Buat Penjelasan AI (OpenAI)'
                : 'Tampilkan Ringkasan Terstruktur (Mode Non-AI)'}
          </button>
        ) : (
          <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {aiExplanation.status === 'NOT_CONFIGURED' && (
              <div className="text-[11px] text-amber-600 dark:text-amber-400">
                OpenAI API belum dikonfigurasi di server. Menampilkan ringkasan deterministik dari
                Technical Analysis Engine.
              </div>
            )}
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Kondisi Market: </span>
              {aiExplanation.marketCondition}
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Skenario Bullish: </span>
              {aiExplanation.bullishScenario}
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Skenario Bearish: </span>
              {aiExplanation.bearishScenario}
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Catatan Risiko: </span>
              {aiExplanation.riskNotes}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
