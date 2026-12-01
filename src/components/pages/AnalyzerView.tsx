import { useMemo, useState } from 'react';
import { Bookmark, Search } from 'lucide-react';
import { INSTRUMENTS, TIMEFRAMES } from '../../lib/market-data/instruments';
import type {
  AIExplanation,
  IndicatorSeriesBundle,
  Instrument,
  MarketCategory,
  MarketDataResponse,
  RiskConfig,
  Timeframe,
  TradingSignal,
} from '../../types/trading';
import { IndicatorPanel } from '../analyzer/IndicatorPanel';
import { CandlestickChart, type ChartOverlaysConfig } from '../charts/CandlestickChart';
import { SignalPanel } from '../signals/SignalPanel';

interface AnalyzerViewProps {
  instrument: Instrument;
  timeframe: Timeframe;
  marketData: MarketDataResponse | null;
  signal: TradingSignal | null;
  series: IndicatorSeriesBundle | null;
  isLoading: boolean;
  error: string | null;
  theme: 'dark' | 'light';
  isWatchlisted: boolean;
  riskConfig: RiskConfig;
  isSavedInHistory: boolean;
  aiExplanation: AIExplanation | null;
  aiLoading: boolean;
  openAiConfigured: boolean;
  onSelectInstrument: (symbol: string) => void;
  onSelectTimeframe: (tf: Timeframe) => void;
  onToggleWatchlist: (symbol: string) => void;
  onUpdateRiskConfig: (next: RiskConfig) => void;
  onSaveToHistory: (signal: TradingSignal) => void;
  onRequestAI: () => void;
}

const CATEGORIES: ('All' | MarketCategory)[] = [
  'All',
  'Forex',
  'Crypto',
  'Commodities',
  'Indices',
  'Stocks',
];

export function AnalyzerView({
  instrument,
  timeframe,
  marketData,
  signal,
  series,
  isLoading,
  error,
  theme,
  isWatchlisted,
  riskConfig,
  isSavedInHistory,
  aiExplanation,
  aiLoading,
  openAiConfigured,
  onSelectInstrument,
  onSelectTimeframe,
  onToggleWatchlist,
  onUpdateRiskConfig,
  onSaveToHistory,
  onRequestAI,
}: AnalyzerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | MarketCategory>('All');
  const [overlays, setOverlays] = useState<ChartOverlaysConfig>({
    ema20: true,
    ema50: true,
    ema200: true,
    bollinger: false,
    supportResistance: true,
    signalLevels: true,
    volume: true,
  });

  const filteredInstruments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INSTRUMENTS.filter((item) => {
      const matchCat = categoryFilter === 'All' || item.category === categoryFilter;
      const matchQuery =
        !q ||
        item.symbol.toLowerCase().includes(q) ||
        item.displayName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [searchQuery, categoryFilter]);

  const toggleOverlay = (key: keyof ChartOverlaysConfig) => {
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-4">
      {/* Instrument Search & Selector Bar */}
      <div className="p-3 rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari instrumen CFD..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          <select
            aria-label="Pilih Instrumen"
            value={instrument.symbol}
            onChange={(e) => onSelectInstrument(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] text-xs font-medium text-slate-900 dark:text-white"
          >
            {filteredInstruments.length === 0 ? (
              <option value={instrument.symbol}>{instrument.displayName}</option>
            ) : (
              filteredInstruments.map((item) => (
                <option key={item.symbol} value={item.symbol}>
                  {item.displayName} ({item.category})
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            onClick={() => onToggleWatchlist(instrument.symbol)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              isWatchlisted
                ? 'border-[#3B82F6] bg-[#3B82F6]/10 text-[#3B82F6]'
                : 'border-slate-200 dark:border-[#1F2937] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isWatchlisted ? 'Di Watchlist' : 'Simpan Watchlist'}</span>
          </button>
        </div>
      </div>

      {/* Quick Instrument Strip when searching */}
      {searchQuery.trim().length > 0 && filteredInstruments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {filteredInstruments.map((item) => (
            <button
              key={item.symbol}
              type="button"
              onClick={() => {
                onSelectInstrument(item.symbol);
                setSearchQuery('');
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                item.symbol === instrument.symbol
                  ? 'border-[#3B82F6] bg-[#3B82F6]/10 text-[#3B82F6]'
                  : 'border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300'
              }`}
            >
              {item.symbol} · {item.category}
            </button>
          ))}
        </div>
      )}

      {/* Main Split: Chart Left, Analysis Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Chart Column */}
        <div className="xl:col-span-8 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
            {/* Timeframes & Overlay Toolbar */}
            <div className="px-3 py-2.5 border-b border-slate-200 dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf.value}
                    type="button"
                    onClick={() => onSelectTimeframe(tf.value)}
                    className={`px-2.5 py-1.5 rounded-md font-mono text-xs font-medium transition-colors cursor-pointer ${
                      timeframe === tf.value
                        ? 'bg-[#3B82F6] text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    ['ema20', 'EMA 20'],
                    ['ema50', 'EMA 50'],
                    ['ema200', 'EMA 200'],
                    ['bollinger', 'BB(20,2)'],
                    ['supportResistance', 'S/R'],
                    ['signalLevels', 'Entry/SL/TP'],
                    ['volume', 'Vol'],
                  ] as [keyof ChartOverlaysConfig, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleOverlay(key)}
                    className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors cursor-pointer ${
                      overlays[key]
                        ? 'border-[#3B82F6]/50 bg-[#3B82F6]/10 text-[#3B82F6]'
                        : 'border-slate-200 dark:border-[#1F2937] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Chart Viewport */}
            {error ? (
              <div className="p-8 text-center space-y-2">
                <div className="text-sm font-semibold text-[#DC2626]">Gagal Memuat Data Market</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  {error}
                </p>
              </div>
            ) : isLoading && !marketData ? (
              <div className="h-[460px] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                Memuat data candlestick dan menghitung indikator...
              </div>
            ) : marketData ? (
              <CandlestickChart
                candles={marketData.candles}
                instrument={instrument}
                series={series}
                signal={signal}
                overlays={overlays}
                theme={theme}
                height={460}
              />
            ) : null}

            {/* Disclaimer Footer */}
            {marketData && (
              <div className="px-3 py-2 border-t border-slate-200 dark:border-[#1F2937] text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span>{marketData.disclaimer}</span>
                <span className="font-mono">Provider: {marketData.provider}</span>
              </div>
            )}
          </div>

          {/* Below Chart on Desktop: Indicator Breakdown */}
          {signal && <IndicatorPanel signal={signal} instrument={instrument} />}
        </div>

        {/* Right Signal & AI Analysis Panel */}
        <div className="xl:col-span-4">
          {signal ? (
            <SignalPanel
              signal={signal}
              instrument={instrument}
              riskConfig={riskConfig}
              onUpdateRiskConfig={onUpdateRiskConfig}
              onSaveToHistory={onSaveToHistory}
              isSavedInHistory={isSavedInHistory}
              aiExplanation={aiExplanation}
              aiLoading={aiLoading}
              openAiConfigured={openAiConfigured}
              onRequestAI={onRequestAI}
            />
          ) : (
            <div className="p-6 rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] text-xs text-slate-500 dark:text-slate-400">
              Menunggu hasil analisis sinyal teknikal...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
