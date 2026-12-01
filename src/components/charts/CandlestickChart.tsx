import { useEffect, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type SeriesMarker,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import type {
  Candle,
  IndicatorSeriesBundle,
  Instrument,
  TradingSignal,
} from '../../types/trading';

export interface ChartOverlaysConfig {
  ema20: boolean;
  ema50: boolean;
  ema200: boolean;
  bollinger: boolean;
  supportResistance: boolean;
  signalLevels: boolean;
  volume: boolean;
}

interface CandlestickChartProps {
  candles: Candle[];
  instrument: Instrument;
  series: IndicatorSeriesBundle | null;
  signal: TradingSignal | null;
  overlays: ChartOverlaysConfig;
  theme: 'dark' | 'light';
  height?: number;
}

interface CrosshairReadout {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  time: string;
}

export function CandlestickChart({
  candles,
  instrument,
  series,
  signal,
  overlays,
  theme,
  height = 460,
}: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const [readout, setReadout] = useState<CrosshairReadout | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isDark = theme === 'dark';

    const chart = createChart(container, {
      width: container.clientWidth,
      height,
      layout: {
        background: {
          type: ColorType.Solid,
          color: isDark ? '#080B12' : '#FFFFFF',
        },
        textColor: isDark ? '#94A3B8' : '#475569',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isDark ? '#141B29' : '#F1F5F9' },
        horzLines: { color: isDark ? '#141B29' : '#F1F5F9' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: isDark ? '#334155' : '#CBD5E1',
          labelBackgroundColor: '#1E293B',
        },
        horzLine: {
          color: isDark ? '#334155' : '#CBD5E1',
          labelBackgroundColor: '#1E293B',
        },
      },
      rightPriceScale: {
        borderColor: isDark ? '#1F2937' : '#E2E8F0',
      },
      timeScale: {
        borderColor: isDark ? '#1F2937' : '#E2E8F0',
        timeVisible: true,
        secondsVisible: false,
      },
    });

    chartRef.current = chart;

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#16A34A',
      downColor: '#DC2626',
      borderVisible: false,
      wickUpColor: '#16A34A',
      wickDownColor: '#DC2626',
      priceFormat: {
        type: 'price',
        precision: instrument.decimals,
        minMove: 1 / Math.pow(10, instrument.decimals),
      },
    });
    candleSeriesRef.current = candleSeries;

    const candleData = candles.map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));
    candleSeries.setData(candleData);

    // Volume histogram
    if (overlays.volume) {
      const volumeSeries = chart.addSeries(HistogramSeries, {
        priceFormat: { type: 'volume' },
        priceScaleId: '',
      });
      volumeSeries.priceScale().applyOptions({
        scaleMargins: { top: 0.82, bottom: 0 },
      });
      volumeSeries.setData(
        candles.map((c) => ({
          time: c.time as UTCTimestamp,
          value: c.volume,
          color:
            c.close >= c.open
              ? 'rgba(22, 163, 74, 0.25)'
              : 'rgba(220, 38, 38, 0.25)',
        }))
      );
    }

    // Helper for indicator line series
    const addLineOverlay = (
      values: (number | null)[],
      color: string,
      lineWidth: 1 | 2 = 1,
      lineStyle: LineStyle = LineStyle.Solid
    ) => {
      const lineSeries = chart.addSeries(LineSeries, {
        color,
        lineWidth,
        lineStyle,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      const lineData = values
        .map((val, idx) =>
          val !== null && candles[idx]
            ? { time: candles[idx].time as UTCTimestamp, value: val }
            : null
        )
        .filter((pt): pt is { time: UTCTimestamp; value: number } => pt !== null);

      if (lineData.length > 0) {
        lineSeries.setData(lineData);
      }
    };

    if (series) {
      if (overlays.ema20) addLineOverlay(series.ema20, '#3B82F6', 2);
      if (overlays.ema50) addLineOverlay(series.ema50, '#F59E0B', 2);
      if (overlays.ema200) addLineOverlay(series.ema200, '#A855F7', 2);
      if (overlays.bollinger) {
        addLineOverlay(series.bollingerBands.upper, '#64748B', 1, LineStyle.Dashed);
        addLineOverlay(series.bollingerBands.middle, '#475569', 1, LineStyle.Dotted);
        addLineOverlay(series.bollingerBands.lower, '#64748B', 1, LineStyle.Dashed);
      }
    }

    // Price lines for Support/Resistance & Signal Entry/SL/TP
    priceLinesRef.current = [];
    if (signal && overlays.supportResistance) {
      if (signal.supportResistance.nearestSupport !== null) {
        priceLinesRef.current.push(
          candleSeries.createPriceLine({
            price: signal.supportResistance.nearestSupport,
            color: '#16A34A',
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            title: 'Support',
          })
        );
      }
      if (signal.supportResistance.nearestResistance !== null) {
        priceLinesRef.current.push(
          candleSeries.createPriceLine({
            price: signal.supportResistance.nearestResistance,
            color: '#DC2626',
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            title: 'Resistance',
          })
        );
      }
    }

    if (signal && overlays.signalLevels && signal.signal !== 'WAIT') {
      if (signal.entryPrice !== null) {
        priceLinesRef.current.push(
          candleSeries.createPriceLine({
            price: signal.entryPrice,
            color: '#3B82F6',
            lineWidth: 2,
            lineStyle: LineStyle.Solid,
            axisLabelVisible: true,
            title: `${signal.signal} Entry`,
          })
        );
      }
      if (signal.stopLoss !== null) {
        priceLinesRef.current.push(
          candleSeries.createPriceLine({
            price: signal.stopLoss,
            color: '#DC2626',
            lineWidth: 2,
            lineStyle: LineStyle.Solid,
            axisLabelVisible: true,
            title: 'SL',
          })
        );
      }
      if (signal.takeProfit1 !== null) {
        priceLinesRef.current.push(
          candleSeries.createPriceLine({
            price: signal.takeProfit1,
            color: '#16A34A',
            lineWidth: 2,
            lineStyle: LineStyle.Solid,
            axisLabelVisible: true,
            title: 'TP1',
          })
        );
      }
      if (signal.takeProfit2 !== null) {
        priceLinesRef.current.push(
          candleSeries.createPriceLine({
            price: signal.takeProfit2,
            color: '#22C55E',
            lineWidth: 1,
            lineStyle: LineStyle.Dotted,
            axisLabelVisible: true,
            title: 'TP2',
          })
        );
      }

      const lastCandle = candles[candles.length - 1];
      if (lastCandle) {
        const markers: SeriesMarker<Time>[] = [
          {
            time: lastCandle.time as UTCTimestamp,
            position: signal.signal === 'BUY' ? 'belowBar' : 'aboveBar',
            color: signal.signal === 'BUY' ? '#16A34A' : '#DC2626',
            shape: signal.signal === 'BUY' ? 'arrowUp' : 'arrowDown',
            text: signal.signal,
          },
        ];
        createSeriesMarkers(candleSeries, markers);
      }
    }

    // Set initial visible range to the latest 95 candles for crisp readability
    if (candles.length > 95) {
      chart.timeScale().setVisibleLogicalRange({
        from: candles.length - 95,
        to: candles.length + 4,
      });
    } else {
      chart.timeScale().fitContent();
    }

    // Default readout to last candle
    const latest = candles[candles.length - 1];
    if (latest) {
      setReadout({
        open: latest.open,
        high: latest.high,
        low: latest.low,
        close: latest.close,
        volume: latest.volume,
        time: new Date(latest.time * 1000).toLocaleString('id-ID'),
      });
    }

    chart.subscribeCrosshairMove((param) => {
      if (!param.time || !param.seriesData) {
        if (latest) {
          setReadout({
            open: latest.open,
            high: latest.high,
            low: latest.low,
            close: latest.close,
            volume: latest.volume,
            time: new Date(latest.time * 1000).toLocaleString('id-ID'),
          });
        }
        return;
      }
      const ts = Number(param.time);
      const matched = candles.find((c) => c.time === ts);
      if (matched) {
        setReadout({
          open: matched.open,
          high: matched.high,
          low: matched.low,
          close: matched.close,
          volume: matched.volume,
          time: new Date(matched.time * 1000).toLocaleString('id-ID'),
        });
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
        });
      }
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      priceLinesRef.current = [];
    };
  }, [candles, instrument, series, signal, overlays, theme, height]);

  return (
    <div className="relative w-full">
      {readout && (
        <div className="px-3 py-2 border-b border-slate-200 dark:border-[#1F2937] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-[#0D121D]">
          <span className="text-slate-400 dark:text-slate-500">{readout.time}</span>
          <span>
            O <strong className="text-slate-900 dark:text-white">{readout.open.toFixed(instrument.decimals)}</strong>
          </span>
          <span>
            H <strong className="text-slate-900 dark:text-white">{readout.high.toFixed(instrument.decimals)}</strong>
          </span>
          <span>
            L <strong className="text-slate-900 dark:text-white">{readout.low.toFixed(instrument.decimals)}</strong>
          </span>
          <span>
            C{' '}
            <strong
              className={
                readout.close >= readout.open ? 'text-[#16A34A]' : 'text-[#DC2626]'
              }
            >
              {readout.close.toFixed(instrument.decimals)}
            </strong>
          </span>
          <span>
            Vol <strong className="text-slate-900 dark:text-white">{readout.volume.toLocaleString('id-ID')}</strong>
          </span>
        </div>
      )}
      <div ref={containerRef} className="w-full" style={{ height }} />
    </div>
  );
}
