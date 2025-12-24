'use client';

import { createChart, ColorType, IChartApi, ISeriesApi, Time, UTCTimestamp, CrosshairMode } from 'lightweight-charts';
import React, { useEffect, useRef, useState } from 'react';

interface ChartProps {
    data: {
        time: string;
        open: number;
        high: number;
        low: number;
        close: number;
        volume?: number;
    }[];
    colors?: {
        backgroundColor?: string;
        lineColor?: string;
        textColor?: string;
        areaTopColor?: string;
        areaBottomColor?: string;
    };
}

export const InteractiveChart: React.FC<ChartProps> = ({
    data,
    colors = {
        backgroundColor: '#1E293B', // keeping dark background
        lineColor: '#2962FF',
        textColor: '#DDD',
        areaTopColor: '#2962FF',
        areaBottomColor: 'rgba(41, 98, 255, 0.28)',
    }
}) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<IChartApi | null>(null);

    useEffect(() => {
        if (!chartContainerRef.current) return;

        const handleResize = () => {
            if (chartRef.current && chartContainerRef.current) {
                chartRef.current.applyOptions({ width: chartContainerRef.current.clientWidth });
            }
        };

        // Initialize Chart
        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: colors.backgroundColor },
                textColor: colors.textColor,
            },
            width: chartContainerRef.current.clientWidth,
            height: 400,
            grid: {
                vertLines: { color: '#334155' },
                horzLines: { color: '#334155' },
            },
            crosshair: {
                mode: CrosshairMode.Normal,
            },
            timeScale: {
                borderColor: '#475569',
                timeVisible: true,
            },
        });

        chartRef.current = chart;

        // Add Candlestick Series
        const candlestickSeries = chart.addCandlestickSeries({
            upColor: '#22c55e',
            downColor: '#ef4444',
            borderVisible: false,
            wickUpColor: '#22c55e',
            wickDownColor: '#ef4444',
        });

        // Format data for lightweight-charts
        const chartData = data.map(d => ({
            time: (new Date(d.time).getTime() / 1000) as UTCTimestamp,
            open: d.open,
            high: d.high,
            low: d.low,
            close: d.close,
        })).sort((a, b) => a.time - b.time); // Ensure sorted order

        candlestickSeries.setData(chartData);

        // Add Volume Series (Histogram) - Separated in a new pane
        if (data[0]?.volume !== undefined) {
            const volumeSeries = chart.addHistogramSeries({
                priceFormat: {
                    type: 'volume',
                },
                priceScaleId: '', // Set as an overlay
            });

            volumeSeries.priceScale().applyOptions({
                scaleMargins: {
                    top: 0.8, // Highest volume bar will be 80% down the chart
                    bottom: 0,
                },
            });

            const volumeData = data.map(d => ({
                time: (new Date(d.time).getTime() / 1000) as UTCTimestamp,
                value: d.volume || 0,
                color: d.close >= d.open ? 'rgba(34, 197, 94, 0.5)' : 'rgba(239, 68, 68, 0.5)',
            })).sort((a, b) => a.time - b.time);

            volumeSeries.setData(volumeData);
        }

        // Fit content
        chart.timeScale().fitContent();

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            chart.remove();
        };
    }, [data, colors]);

    return (
        <div className="w-full relative">
            <div ref={chartContainerRef} className="w-full rounded-lg overflow-hidden shadow-lg border border-slate-700" />
        </div>
    );
};

export default InteractiveChart;
