import { TIMEFRAMES } from '../../lib/market-data/instruments';
import type { AppSettings, BackendProviderStatus } from '../../types/trading';

interface SettingsViewProps {
  settings: AppSettings;
  providerStatus: BackendProviderStatus | null;
  onUpdateSettings: (next: AppSettings) => void;
}

export function SettingsView({
  settings,
  providerStatus,
  onUpdateSettings,
}: SettingsViewProps) {
  const canUseLive = Boolean(providerStatus?.marketProviderConfigured);

  return (
    <div className="max-w-3xl space-y-6">
      {/* Theme & Default Timeframe */}
      <section className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 space-y-4">
        <div>
          <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Tampilan & Timeframe Default
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pengaturan tersimpan otomatis di browser Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <span className="text-slate-600 dark:text-slate-300 font-medium block">
              Tema Aplikasi
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['dark', 'light'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, theme: mode })}
                  className={`py-2 px-3 rounded-lg border font-medium cursor-pointer transition-colors ${
                    settings.theme === mode
                      ? 'border-[#3B82F6] bg-[#3B82F6]/10 text-[#3B82F6]'
                      : 'border-slate-200 dark:border-[#1F2937] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {mode === 'dark' ? 'Dark Terminal' : 'Light Mode'}
                </button>
              ))}
            </div>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-slate-600 dark:text-slate-300 font-medium block">
              Timeframe Default
            </span>
            <select
              value={settings.defaultTimeframe}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  defaultTimeframe: e.target.value as AppSettings['defaultTimeframe'],
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] text-slate-900 dark:text-white font-mono"
            >
              {TIMEFRAMES.map((tf) => (
                <option key={tf.value} value={tf.value}>
                  {tf.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Market Data Provider Mode */}
      <section className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 space-y-4">
        <div>
          <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Market Data Provider
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            LIVE MODE hanya dapat diaktifkan apabila TWELVE_DATA_API_KEY dikonfigurasi pada server.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, dataMode: 'DEMO' })}
            className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
              settings.dataMode === 'DEMO'
                ? 'border-[#3B82F6] bg-[#3B82F6]/10'
                : 'border-slate-200 dark:border-[#1F2937]'
            }`}
          >
            <div className="font-semibold text-slate-900 dark:text-white">
              DEMO MODE (SIMULATED DATA)
            </div>
            <div className="text-slate-500 dark:text-slate-400 mt-1">
              Dataset historis statis deterministik. Aman untuk verifikasi indikator dan simulasi.
            </div>
          </button>

          <button
            type="button"
            disabled={!canUseLive}
            onClick={() => {
              if (canUseLive) {
                onUpdateSettings({ ...settings, dataMode: 'LIVE' });
              }
            }}
            className={`p-3.5 rounded-lg border text-left transition-colors ${
              !canUseLive
                ? 'opacity-60 cursor-not-allowed border-slate-200 dark:border-[#1F2937]'
                : settings.dataMode === 'LIVE'
                  ? 'border-[#16A34A] bg-[#16A34A]/10 cursor-pointer'
                  : 'border-slate-200 dark:border-[#1F2937] cursor-pointer'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900 dark:text-white">LIVE MODE</span>
              <span
                className={`font-mono text-[11px] ${
                  canUseLive ? 'text-[#16A34A]' : 'text-amber-500'
                }`}
              >
                {canUseLive ? 'CONFIGURED' : 'NOT CONFIGURED'}
              </span>
            </div>
            <div className="text-slate-500 dark:text-slate-400 mt-1">
              Menggunakan Twelve Data REST API resmi. Harga eksternal dapat berbeda dari kuotasi
              Stockity.
            </div>
          </button>
        </div>

        {/* Server Integration Status */}
        <div className="pt-3 border-t border-slate-200 dark:border-[#1F2937] space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">
              Twelve Data API (TWELVE_DATA_API_KEY)
            </span>
            <span
              className={`font-mono font-semibold ${
                providerStatus?.marketProviderConfigured ? 'text-[#16A34A]' : 'text-amber-500'
              }`}
            >
              {providerStatus?.marketProviderConfigured ? 'CONFIGURED' : 'NOT CONFIGURED'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">
              OpenAI API Opsional (OPENAI_API_KEY)
            </span>
            <span
              className={`font-mono font-semibold ${
                providerStatus?.openAiConfigured ? 'text-[#16A34A]' : 'text-amber-500'
              }`}
            >
              {providerStatus?.openAiConfigured
                ? `CONFIGURED (${providerStatus.openAiModel})`
                : 'NOT CONFIGURED'}
            </span>
          </div>
        </div>
      </section>

      {/* Default Risk Management */}
      <section className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 space-y-4">
        <div>
          <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Konfigurasi Manajemen Risiko Default
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Digunakan oleh Signal Engine untuk menghitung Stop Loss, Take Profit, dan Position Size.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1 block">
            <span className="text-slate-500 dark:text-slate-400 block">Saldo Akun (USD)</span>
            <input
              type="number"
              min={10}
              step={100}
              value={settings.riskConfig.accountBalance}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  riskConfig: {
                    ...settings.riskConfig,
                    accountBalance: Math.max(10, Number(e.target.value) || 100),
                  },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] font-mono text-slate-900 dark:text-white"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-slate-500 dark:text-slate-400 block">Risiko per Transaksi (%)</span>
            <input
              type="number"
              min={0.1}
              max={10}
              step={0.1}
              value={settings.riskConfig.riskPercent}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  riskConfig: {
                    ...settings.riskConfig,
                    riskPercent: Math.max(0.1, Math.min(10, Number(e.target.value) || 1)),
                  },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] font-mono text-slate-900 dark:text-white"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-slate-500 dark:text-slate-400 block">Stop Loss ATR Multiplier</span>
            <input
              type="number"
              min={0.8}
              max={3.5}
              step={0.1}
              value={settings.riskConfig.atrSlMultiplier}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  riskConfig: {
                    ...settings.riskConfig,
                    atrSlMultiplier: Math.max(0.8, Math.min(3.5, Number(e.target.value) || 1.5)),
                  },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] font-mono text-slate-900 dark:text-white"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-slate-500 dark:text-slate-400 block">Minimum Risk : Reward</span>
            <input
              type="number"
              min={1.1}
              max={4.0}
              step={0.1}
              value={settings.riskConfig.minRiskReward}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  riskConfig: {
                    ...settings.riskConfig,
                    minRiskReward: Math.max(1.1, Math.min(4.0, Number(e.target.value) || 1.5)),
                  },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#080B12] font-mono text-slate-900 dark:text-white"
            />
          </label>
        </div>
      </section>
    </div>
  );
}
