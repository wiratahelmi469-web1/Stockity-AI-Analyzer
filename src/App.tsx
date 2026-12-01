import { useCallback, useEffect, useMemo, useState } from 'react';
import { MobileNav } from './components/layout/MobileNav';
import { MarketHeader } from './components/layout/MarketHeader';
import { Sidebar } from './components/layout/Sidebar';
import { AnalyzerView } from './components/pages/AnalyzerView';
import { DashboardView, type InstrumentOverviewRow } from './components/pages/DashboardView';
import { HistoryView } from './components/pages/HistoryView';
import { SettingsView } from './components/pages/SettingsView';
import { SignalsView } from './components/pages/SignalsView';
import { WatchlistView } from './components/pages/WatchlistView';
import { analyzeCandles, evaluateSignalOutcome, generateSignal } from './lib/analysis/engine';
import {
  fetchAIExplanation,
  fetchMarketData,
  fetchProviderStatus,
} from './lib/market-data/adapter';
import { getDemoCandles } from './lib/market-data/demoDataset';
import { INSTRUMENTS, findInstrument } from './lib/market-data/instruments';
import {
  loadSettings,
  loadSignalHistory,
  loadWatchlist,
  saveSettings,
  saveSignalHistory,
  saveWatchlist,
} from './lib/storage/localStore';
import type {
  AIExplanation,
  ActivePage,
  AppSettings,
  BackendProviderStatus,
  MarketDataResponse,
  RiskConfig,
  SignalHistoryItem,
  Timeframe,
  TradingSignal,
} from './types/trading';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activePage, setActivePage] = useState<ActivePage>('analyzer');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('BTC/USD');
  const [timeframe, setTimeframe] = useState<Timeframe>(() => loadSettings().defaultTimeframe);

  const [watchlist, setWatchlist] = useState<string[]>(() => loadWatchlist());
  const [history, setHistory] = useState<SignalHistoryItem[]>(() => loadSignalHistory());

  const [providerStatus, setProviderStatus] = useState<BackendProviderStatus | null>(null);
  const [marketData, setMarketData] = useState<MarketDataResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [aiExplanation, setAiExplanation] = useState<AIExplanation | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  // Sync dark/light class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Fetch server-side integration configuration status
  useEffect(() => {
    fetchProviderStatus()
      .then((status) => {
        setProviderStatus(status);
        // Never allow LIVE mode if provider is unconfigured on server
        if (!status.marketProviderConfigured && settings.dataMode === 'LIVE') {
          const fallback = { ...settings, dataMode: 'DEMO' as const };
          setSettings(fallback);
          saveSettings(fallback);
        }
      })
      .catch(() => {
        setProviderStatus({
          marketProviderConfigured: false,
          marketProviderName: 'Twelve Data REST API',
          openAiConfigured: false,
          openAiModel: 'gpt-4o-mini',
        });
      });
  }, []);

  const activeInstrument = useMemo(
    () => findInstrument(selectedSymbol) ?? INSTRUMENTS[0],
    [selectedSymbol]
  );

  const loadActiveMarket = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setAiExplanation(null);
    try {
      const response = await fetchMarketData(selectedSymbol, timeframe, settings.dataMode);
      setMarketData(response);
    } catch (err) {
      setMarketData(null);
      setLoadError(err instanceof Error ? err.message : 'Gagal mengambil data market.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedSymbol, timeframe, settings.dataMode]);

  useEffect(() => {
    loadActiveMarket();
  }, [loadActiveMarket]);

  const analysis = useMemo(() => {
    if (!marketData || marketData.candles.length === 0) return null;
    return analyzeCandles(
      marketData.candles,
      marketData.instrument.symbol,
      marketData.timeframe,
      marketData.mode,
      marketData.isSimulated,
      settings.riskConfig
    );
  }, [marketData, settings.riskConfig]);

  // Multi-instrument overview computed deterministically for Dashboard, Watchlist & Scanner
  const overviews = useMemo<InstrumentOverviewRow[]>(() => {
    return INSTRUMENTS.map((inst) => {
      if (
        marketData &&
        inst.symbol === marketData.instrument.symbol &&
        analysis
      ) {
        return {
          instrument: inst,
          price: marketData.currentPrice,
          changePercent: marketData.changePercent,
          signal: analysis.signal,
        };
      }
      const candles = getDemoCandles(inst.symbol, timeframe, 260);
      const last = candles[candles.length - 1];
      const prev = candles[candles.length - 2] ?? last;
      const changePct = prev.close !== 0 ? ((last.close - prev.close) / prev.close) * 100 : 0;
      const sig = generateSignal(
        candles,
        inst.symbol,
        timeframe,
        'DEMO',
        true,
        settings.riskConfig
      );
      return {
        instrument: inst,
        price: last.close,
        changePercent: changePct,
        signal: sig,
      };
    });
  }, [timeframe, settings.riskConfig, marketData, analysis]);

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleUpdateRiskConfig = (nextRisk: RiskConfig) => {
    handleUpdateSettings({ ...settings, riskConfig: nextRisk });
  };

  const handleToggleWatchlist = (symbol: string) => {
    setWatchlist((prev) => {
      const next = prev.includes(symbol)
        ? prev.filter((s) => s !== symbol)
        : [...prev, symbol];
      saveWatchlist(next);
      return next;
    });
  };

  const handleSelectInstrument = (symbol: string, navigateTo?: ActivePage) => {
    setSelectedSymbol(symbol);
    if (navigateTo) {
      setActivePage(navigateTo);
    }
  };

  const activeSignal = analysis?.signal ?? null;
  const isSavedInHistory = Boolean(
    activeSignal && history.some((item) => item.id === activeSignal.id)
  );

  const handleSaveToHistory = (signalToSave: TradingSignal) => {
    setHistory((prev) => {
      if (prev.some((item) => item.id === signalToSave.id)) return prev;
      const entry: SignalHistoryItem = {
        ...signalToSave,
        status: signalToSave.signal === 'WAIT' ? 'WAIT_LOG' : 'OPEN',
      };
      const next = [entry, ...prev].slice(0, 100);
      saveSignalHistory(next);
      return next;
    });
  };

  const handleEvaluateHistoryItem = async (id: string) => {
    const target = history.find((item) => item.id === id);
    if (!target) return;

    let latestPrice: number;
    if (marketData && marketData.instrument.symbol === target.symbol) {
      latestPrice = marketData.currentPrice;
    } else {
      try {
        const res = await fetchMarketData(target.symbol, target.timeframe, settings.dataMode);
        latestPrice = res.currentPrice;
      } catch {
        const fallbackCandles = getDemoCandles(target.symbol, target.timeframe, 260);
        latestPrice = fallbackCandles[fallbackCandles.length - 1].close;
      }
    }

    const evaluation = evaluateSignalOutcome(target, latestPrice);
    setHistory((prev) => {
      const next = prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: evaluation.status,
              evaluatedAt: new Date().toISOString(),
              evaluationNote: evaluation.note,
            }
          : item
      );
      saveSignalHistory(next);
      return next;
    });
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveSignalHistory(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveSignalHistory([]);
  };

  const handleRequestAI = async () => {
    if (!activeSignal) return;
    setAiLoading(true);
    try {
      const result = await fetchAIExplanation(activeSignal);
      setAiExplanation(result);
    } catch {
      setAiExplanation({
        configured: Boolean(providerStatus?.openAiConfigured),
        status: 'ERROR',
        marketCondition: 'Gagal menghubungi endpoint penjelasan AI.',
        signalRationale: activeSignal.reasons.join(' '),
        indicatorSummary: '-',
        riskNotes: 'Gunakan angka hasil kalkulasi mesin teknikal secara langsung.',
        bullishScenario: '-',
        bearishScenario: '-',
        generatedAt: new Date().toISOString(),
      });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#080B12] text-slate-900 dark:text-slate-100">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        dataMode={settings.dataMode}
        watchlistCount={watchlist.length}
        historyCount={history.length}
      />

      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        <MarketHeader
          activePage={activePage}
          instrument={activeInstrument}
          timeframe={timeframe}
          currentPrice={marketData?.currentPrice ?? null}
          change={marketData?.change ?? 0}
          changePercent={marketData?.changePercent ?? 0}
          dataMode={settings.dataMode}
          status={loadError ? 'ERROR' : (marketData?.status ?? 'LOADING')}
          lastUpdated={marketData?.lastUpdated ?? null}
          isLoading={isLoading}
          onRefresh={loadActiveMarket}
        />

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardView
              activeMarket={marketData}
              activeSignal={activeSignal}
              overviews={overviews}
              watchlistSymbols={watchlist}
              history={history}
              onSelectInstrument={handleSelectInstrument}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'analyzer' && (
            <AnalyzerView
              instrument={activeInstrument}
              timeframe={timeframe}
              marketData={marketData}
              signal={activeSignal}
              series={analysis?.series ?? null}
              isLoading={isLoading}
              error={loadError}
              theme={settings.theme}
              isWatchlisted={watchlist.includes(activeInstrument.symbol)}
              riskConfig={settings.riskConfig}
              isSavedInHistory={isSavedInHistory}
              aiExplanation={aiExplanation}
              aiLoading={aiLoading}
              openAiConfigured={Boolean(providerStatus?.openAiConfigured)}
              onSelectInstrument={(sym) => handleSelectInstrument(sym)}
              onSelectTimeframe={setTimeframe}
              onToggleWatchlist={handleToggleWatchlist}
              onUpdateRiskConfig={handleUpdateRiskConfig}
              onSaveToHistory={handleSaveToHistory}
              onRequestAI={handleRequestAI}
            />
          )}

          {activePage === 'signals' && (
            <SignalsView
              overviews={overviews}
              activeInstrument={activeInstrument}
              activeSignal={activeSignal}
              riskConfig={settings.riskConfig}
              isSavedInHistory={isSavedInHistory}
              aiExplanation={aiExplanation}
              aiLoading={aiLoading}
              openAiConfigured={Boolean(providerStatus?.openAiConfigured)}
              onSelectInstrument={(sym) => handleSelectInstrument(sym)}
              onOpenInAnalyzer={(sym) => handleSelectInstrument(sym, 'analyzer')}
              onUpdateRiskConfig={handleUpdateRiskConfig}
              onSaveToHistory={handleSaveToHistory}
              onRequestAI={handleRequestAI}
            />
          )}

          {activePage === 'watchlist' && (
            <WatchlistView
              watchlistSymbols={watchlist}
              overviews={overviews}
              onToggleWatchlist={handleToggleWatchlist}
              onOpenInAnalyzer={(sym) => handleSelectInstrument(sym, 'analyzer')}
            />
          )}

          {activePage === 'history' && (
            <HistoryView
              history={history}
              onEvaluateItem={handleEvaluateHistoryItem}
              onDeleteItem={handleDeleteHistoryItem}
              onClearHistory={handleClearHistory}
            />
          )}

          {activePage === 'settings' && (
            <SettingsView
              settings={settings}
              providerStatus={providerStatus}
              onUpdateSettings={handleUpdateSettings}
            />
          )}
        </main>
      </div>

      <MobileNav activePage={activePage} onNavigate={setActivePage} />
    </div>
  );
}
