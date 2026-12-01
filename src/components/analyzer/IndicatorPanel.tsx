import type { Instrument, TradingSignal } from '../../types/trading';

interface IndicatorPanelProps {
  signal: TradingSignal;
  instrument: Instrument;
}

export function IndicatorPanel({ signal, instrument }: IndicatorPanelProps) {
  const { indicators, trend, supportResistance, candleConfirmation } = signal;
  const d = instrument.decimals;

  const rsi = indicators.rsi14;
  const rsiLabel =
    rsi === null
      ? 'N/A'
      : rsi >= 70
        ? 'Overbought'
        : rsi <= 30
          ? 'Oversold'
          : rsi >= 50
            ? 'Bullish Zone'
            : 'Bearish Zone';

  const macdHist = indicators.macd.histogram;
  const macdLabel =
    indicators.macd.macd === null || indicators.macd.signal === null
      ? 'N/A'
      : indicators.macd.macd > indicators.macd.signal
        ? 'Bullish Cross'
        : 'Bearish Cross';

  return (
    <section className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-[#1F2937] flex items-center justify-between">
        <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
          Indikator Teknikal Terhitung
        </h3>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          {signal.symbol} · {signal.timeframe}
        </span>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-[#1F2937] text-sm">
        {/* Trend & Structure */}
        <div className="p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400">Tren Market</span>
            <span
              className={`font-mono text-xs font-semibold ${
                trend.direction === 'BULLISH'
                  ? 'text-[#16A34A]'
                  : trend.direction === 'BEARISH'
                    ? 'text-[#DC2626]'
                    : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {trend.direction} · {trend.strength}
            </span>
          </div>
          <div className="text-xs text-slate-700 dark:text-slate-300">{trend.emaAlignment}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{trend.structure}</div>
        </div>

        {/* RSI 14 */}
        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-slate-900 dark:text-slate-100 font-medium">RSI (14)</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{rsiLabel}</div>
          </div>
          <div className="font-mono text-right">
            <div
              className={`font-semibold ${
                rsi === null
                  ? 'text-slate-400'
                  : rsi >= 70
                    ? 'text-[#DC2626]'
                    : rsi <= 30
                      ? 'text-[#16A34A]'
                      : 'text-slate-900 dark:text-white'
              }`}
            >
              {rsi !== null ? rsi.toFixed(2) : '-'}
            </div>
          </div>
        </div>

        {/* MACD 12, 26, 9 */}
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-slate-900 dark:text-slate-100 font-medium">MACD (12, 26, 9)</span>
            <span
              className={`text-xs font-medium ${
                macdLabel === 'Bullish Cross'
                  ? 'text-[#16A34A]'
                  : macdLabel === 'Bearish Cross'
                    ? 'text-[#DC2626]'
                    : 'text-slate-400'
              }`}
            >
              {macdLabel}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono text-xs">
            <div>
              <div className="text-slate-400 dark:text-slate-500">MACD</div>
              <div className="text-slate-900 dark:text-slate-100 mt-0.5">
                {indicators.macd.macd !== null ? indicators.macd.macd.toFixed(d) : '-'}
              </div>
            </div>
            <div>
              <div className="text-slate-400 dark:text-slate-500">Signal</div>
              <div className="text-slate-900 dark:text-slate-100 mt-0.5">
                {indicators.macd.signal !== null ? indicators.macd.signal.toFixed(d) : '-'}
              </div>
            </div>
            <div>
              <div className="text-slate-400 dark:text-slate-500">Histogram</div>
              <div
                className={`mt-0.5 ${
                  macdHist === null
                    ? 'text-slate-400'
                    : macdHist >= 0
                      ? 'text-[#16A34A]'
                      : 'text-[#DC2626]'
                }`}
              >
                {macdHist !== null ? macdHist.toFixed(d) : '-'}
              </div>
            </div>
          </div>
        </div>

        {/* EMA 20 / 50 / 200 */}
        <div className="p-4 space-y-2">
          <div className="text-slate-900 dark:text-slate-100 font-medium">
            Exponential Moving Averages
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono text-xs">
            <div>
              <div className="text-[#3B82F6]">EMA 20</div>
              <div className="text-slate-900 dark:text-slate-100 mt-0.5">
                {indicators.ema20 !== null ? indicators.ema20.toFixed(d) : '-'}
              </div>
            </div>
            <div>
              <div className="text-amber-500">EMA 50</div>
              <div className="text-slate-900 dark:text-slate-100 mt-0.5">
                {indicators.ema50 !== null ? indicators.ema50.toFixed(d) : '-'}
              </div>
            </div>
            <div>
              <div className="text-purple-400">EMA 200</div>
              <div className="text-slate-900 dark:text-slate-100 mt-0.5">
                {indicators.ema200 !== null ? indicators.ema200.toFixed(d) : '-'}
              </div>
            </div>
          </div>
        </div>

        {/* Bollinger Bands (20, 2) & ATR (14) */}
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-slate-900 dark:text-slate-100 font-medium">
              Bollinger Bands (20, 2)
            </span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              BW{' '}
              {indicators.bollingerBands.bandwidth !== null
                ? `${indicators.bollingerBands.bandwidth.toFixed(2)}%`
                : '-'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono text-xs">
            <div>
              <div className="text-slate-400 dark:text-slate-500">Upper</div>
              <div className="text-slate-900 dark:text-slate-100 mt-0.5">
                {indicators.bollingerBands.upper !== null
                  ? indicators.bollingerBands.upper.toFixed(d)
                  : '-'}
              </div>
            </div>
            <div>
              <div className="text-slate-400 dark:text-slate-500">Middle</div>
              <div className="text-slate-900 dark:text-slate-100 mt-0.5">
                {indicators.bollingerBands.middle !== null
                  ? indicators.bollingerBands.middle.toFixed(d)
                  : '-'}
              </div>
            </div>
            <div>
              <div className="text-slate-400 dark:text-slate-500">Lower</div>
              <div className="text-slate-900 dark:text-slate-100 mt-0.5">
                {indicators.bollingerBands.lower !== null
                  ? indicators.bollingerBands.lower.toFixed(d)
                  : '-'}
              </div>
            </div>
          </div>
        </div>

        {/* ATR 14 & Support/Resistance */}
        <div className="p-4 grid grid-cols-3 gap-3 font-mono text-xs">
          <div>
            <div className="font-sans text-slate-500 dark:text-slate-400">ATR (14)</div>
            <div className="text-slate-900 dark:text-white font-semibold mt-0.5">
              {indicators.atr14 !== null ? indicators.atr14.toFixed(d) : '-'}
            </div>
          </div>
          <div>
            <div className="font-sans text-slate-500 dark:text-slate-400">Support</div>
            <div className="text-[#16A34A] font-semibold mt-0.5">
              {supportResistance.nearestSupport !== null
                ? supportResistance.nearestSupport.toFixed(d)
                : '-'}
            </div>
          </div>
          <div>
            <div className="font-sans text-slate-500 dark:text-slate-400">Resistance</div>
            <div className="text-[#DC2626] font-semibold mt-0.5">
              {supportResistance.nearestResistance !== null
                ? supportResistance.nearestResistance.toFixed(d)
                : '-'}
            </div>
          </div>
        </div>

        {/* Candle Confirmation */}
        <div className="p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400">Konfirmasi Candle</span>
            <span
              className={`text-xs font-medium ${
                candleConfirmation.bias === 'BULLISH'
                  ? 'text-[#16A34A]'
                  : candleConfirmation.bias === 'BEARISH'
                    ? 'text-[#DC2626]'
                    : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {candleConfirmation.pattern}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {candleConfirmation.description}
          </p>
        </div>
      </div>
    </section>
  );
}
