import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, ArrowDownRight, TrendingUp, Activity, BarChart2 } from 'lucide-react';
import { priceService } from '@/services/price-service';
import { indicatorService } from '@/services/indicator-service';
import InteractiveChart from '@/components/charts/InteractiveChart';
import prisma from '@/lib/db';

interface PageProps {
    params: {
        symbol: string;
    };
}

// Force dynamic rendering as data changes frequently
export const dynamic = 'force-dynamic';

export default async function StockDetailPage({ params }: PageProps) {
    const symbol = decodeURIComponent(params.symbol).toUpperCase();

    // 1. Fetch Stock Details
    const stock = await prisma.stock.findUnique({
        where: { symbol },
    });

    if (!stock) {
        return (
            <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-red-500 mb-4">Stock Not Found</h1>
                    <p className="text-slate-400 mb-8">Could not find symbol: {symbol}</p>
                    <Link href="/manual-scanner" className="text-blue-400 hover:underline flex items-center justify-center gap-2">
                        <ArrowLeft size={20} /> Back to Scanner
                    </Link>
                </div>
            </div>
        );
    }

    // 2. Fetch Historical Data (Last 100 days for free tier)
    const history = await priceService.getPriceData(symbol, '1day', { limit: 100 });

    // Format for chart
    const chartData = history.map((h: any) => ({
        time: h.timestamp.toISOString().split('T')[0],
        open: h.open,
        high: h.high,
        low: h.low,
        close: h.close,
        volume: Number(h.volume),
    })).reverse(); // Ensure chronological order

    // 3. Calculate Key Stats
    const latest = history[0];
    const previous = history[1];
    const price = latest?.close || 0;
    const prevPrice = previous?.close || 0;
    const change = price - prevPrice;
    const changePercent = prevPrice ? (change / prevPrice) * 100 : 0;
    const isPositive = change >= 0;

    const high52w = Math.max(...history.map((h: any) => h.high));
    const low52w = Math.min(...history.map((h: any) => h.low));
    const avgVolume = history.reduce((sum: number, h: any) => sum + Number(h.volume), 0) / history.length;

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
            {/* Header */}
            <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <Link href="/manual-scanner" className="text-slate-400 hover:text-white flex items-center gap-2 mb-2 text-sm">
                        <ArrowLeft size={16} /> Back to Scanner
                    </Link>
                    <div className="flex items-baseline gap-4">
                        <h1 className="text-4xl font-bold text-white tracking-tight">{stock.symbol}</h1>
                        <span className="text-slate-400 text-lg">{stock.name}</span>
                        <span className="bg-slate-800 text-xs px-2 py-1 rounded text-slate-300 border border-slate-700">{stock.sector}</span>
                    </div>
                </div>

                <div className="flex flex-col items-end">
                    <div className="text-4xl font-mono font-semibold text-white">
                        ₹{price.toFixed(2)}
                    </div>
                    <div className={`flex items-center gap-1 text-lg font-medium ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                        {isPositive ? <ArrowUpRight size={24} /> : <ArrowDownRight size={24} />}
                        {change > 0 ? '+' : ''}{change.toFixed(2)} ({changePercent.toFixed(2)}%)
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                        Last Updated: {latest ? new Date(latest.timestamp).toLocaleDateString() : 'N/A'}
                    </div>
                </div>
            </header>

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Chart Section (2 cols) */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 shadow-xl">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold flex items-center gap-2">
                                <Activity size={20} className="text-blue-500" />
                                Price Action
                            </h2>
                            <div className="flex gap-2">
                                <button className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-500 transition">1D</button>
                                <button className="px-3 py-1 text-xs bg-slate-800 text-slate-400 rounded hover:bg-slate-700 transition">1W</button>
                                <button className="px-3 py-1 text-xs bg-slate-800 text-slate-400 rounded hover:bg-slate-700 transition">1M</button>
                            </div>
                        </div>

                        {/* Chart Component */}
                        {chartData.length > 0 ? (
                            <InteractiveChart data={chartData} />
                        ) : (
                            <div className="h-[400px] flex items-center justify-center text-slate-500 bg-slate-950 rounded-lg border border-slate-800 border-dashed">
                                No Chart Data Available
                            </div>
                        )}
                    </div>

                    {/* About Company */}
                    <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
                        <h3 className="text-lg font-semibold mb-3">About {stock.name}</h3>
                        <p className="text-slate-400 leading-relaxed text-sm">
                            {stock.name} operates in the {stock.sector} sector and is part of the {stock.industry || 'General'} industry.
                            {/* Note: Real description would come from fundamental API */}
                            One of the leading companies in its segment with a market capitalization of ₹{((stock.marketCap || 0) / 10000000).toFixed(2)} Cr.
                        </p>
                    </div>
                </div>

                {/* Sidebar Stats (1 col) */}
                <div className="space-y-6">

                    {/* Key Stats Card */}
                    <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
                        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <BarChart2 size={20} className="text-purple-500" />
                            Key Statistics
                        </h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center py-2 border-b border-slate-800">
                                <span className="text-slate-400 text-sm">Open</span>
                                <span className="font-mono">₹{latest?.open.toFixed(2) || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-slate-800">
                                <span className="text-slate-400 text-sm">High</span>
                                <span className="font-mono">₹{latest?.high.toFixed(2) || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-slate-800">
                                <span className="text-slate-400 text-sm">Low</span>
                                <span className="font-mono">₹{latest?.low.toFixed(2) || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-slate-800">
                                <span className="text-slate-400 text-sm">Volume</span>
                                <span className="font-mono">{(Number(latest?.volume) || 0).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-slate-800">
                                <span className="text-slate-400 text-sm">Avg Vol (100D)</span>
                                <span className="font-mono">{Math.round(avgVolume).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-slate-800">
                                <span className="text-slate-400 text-sm">52W High</span>
                                <span className="font-mono text-green-400">₹{high52w.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-slate-800">
                                <span className="text-slate-400 text-sm">52W Low</span>
                                <span className="font-mono text-red-400">₹{low52w.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Technical Summary */}
                    <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
                        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <TrendingUp size={20} className="text-amber-500" />
                            Technical Indicators
                        </h3>
                        {/* 
                Ideally, we would calculate this on the fly or fetch latest. 
                For MVP, showing simple moving averages if data permits 
            */}
                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-slate-400 text-sm">Trend</span>
                                <span className={`px-2 py-0.5 rounded text-xs font-medium ${price > (history[19]?.close || 0) ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                                    {price > (history[19]?.close || 0) ? 'BULLISH' : 'BEARISH'}
                                </span>
                            </div>

                            <div className="p-3 bg-slate-950 rounded border border-slate-800 mt-2">
                                <div className="text-xs text-slate-500 mb-1">Simple Moving Averages</div>
                                <div className="flex justify-between text-sm">
                                    <span>SMA 20</span>
                                    <span className="font-mono text-slate-300">₹{history.length >= 20 ? (history.slice(0, 20).reduce((a: number, b: any) => a + b.close, 0) / 20).toFixed(2) : 'N/A'}</span>
                                </div>
                                <div className="flex justify-between text-sm mt-1">
                                    <span>SMA 50</span>
                                    <span className="font-mono text-slate-300">₹{history.length >= 50 ? (history.slice(0, 50).reduce((a: number, b: any) => a + b.close, 0) / 50).toFixed(2) : 'N/A'}</span>
                                </div>
                            </div>

                            <p className="text-xs text-slate-500 mt-4 leading-tight">
                                * Technicals based on Daily timeframe. Data limited to latest 100 days.
                            </p>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
