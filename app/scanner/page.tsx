'use client';

import { useState } from 'react';
import { TrendingUp, TrendingDown, Zap, BarChart3, AlertCircle, Loader2, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface ScannerResult {
    symbol: string;
    name: string;
    sector: string | null;
    currentPrice: number;
    priceChange: number;
    priceChangePercent: number;
    score: number;
    signals: string[];
    indicators: {
        rsi?: number;
        macd?: number;
        sma20?: number;
        sma50?: number;
    };
}

const presets = [
    {
        id: 'momentum-breakout',
        name: 'Momentum Breakout',
        description: 'Strong momentum stocks with bullish MACD and high volume',
        icon: Zap,
        color: 'blue',
        gradient: 'from-blue-500 to-cyan-500',
    },
    {
        id: 'oversold-bounce',
        name: 'Oversold Bounce',
        description: 'Oversold stocks near lower Bollinger Band',
        icon: TrendingUp,
        color: 'green',
        gradient: 'from-green-500 to-emerald-500',
    },
    {
        id: 'strong-uptrend',
        name: 'Strong Uptrend',
        description: 'Stocks in strong uptrend above all major SMAs',
        icon: BarChart3,
        color: 'purple',
        gradient: 'from-purple-500 to-pink-500',
    },
    {
        id: 'trend-reversal',
        name: 'Trend Reversal',
        description: 'Potential trend reversal with bullish MACD',
        icon: TrendingDown,
        color: 'orange',
        gradient: 'from-orange-500 to-red-500',
    },
];

export default function ScannerPage() {
    const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
    const [results, setResults] = useState<ScannerResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const runScanner = async (presetId: string) => {
        setSelectedPreset(presetId);
        setLoading(true);
        setError(null);

        try {
            const response = await fetch(`/api/scanner/preset/${presetId}`);
            const data = await response.json();

            if (data.success) {
                setResults(data.data.results);
            } else {
                setError(data.error || 'Failed to run scanner');
            }
        } catch (err) {
            setError('Failed to connect to scanner service');
            console.error('Scanner error:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                    Stock Scanner
                </h1>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                    Find trading opportunities based on technical indicators
                </p>
            </div>

            {/* Preset Scanners */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {presets.map((preset) => {
                    const Icon = preset.icon;
                    const isSelected = selectedPreset === preset.id;

                    return (
                        <button
                            key={preset.id}
                            onClick={() => runScanner(preset.id)}
                            disabled={loading}
                            className={`
                relative p-6 rounded-xl border-2 transition-all text-left
                ${isSelected
                                    ? 'border-blue-500 shadow-lg shadow-blue-500/20 bg-blue-50 dark:bg-blue-900/20'
                                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-lg'
                                }
                ${loading ? 'opacity-50 cursor-not-allowed' : ''}
              `}
                        >
                            <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${preset.gradient} flex items-center justify-center mb-4`}>
                                <Icon className="h-6 w-6 text-white" />
                            </div>

                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                                {preset.name}
                            </h3>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                {preset.description}
                            </p>

                            {isSelected && !loading && results.length > 0 && (
                                <div className="absolute top-4 right-4">
                                    <div className="flex items-center space-x-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                                        <span>{results.length} stocks</span>
                                    </div>
                                </div>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Loading State */}
            {loading && (
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12">
                    <div className="flex flex-col items-center justify-center space-y-4">
                        <Loader2 className="h-12 w-12 text-blue-600 dark:text-blue-400 animate-spin" />
                        <div className="text-center">
                            <p className="text-lg font-medium text-slate-900 dark:text-white">
                                Scanning stocks...
                            </p>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                Analyzing technical indicators
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Error State */}
            {error && !loading && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800 p-6">
                    <div className="flex items-start space-x-3">
                        <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                                Scanner Error
                            </h3>
                            <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                                {error}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Results Table */}
            {!loading && !error && results.length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                            Scanner Results
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                            {results.length} stocks matching criteria
                        </p>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
                            <thead className="bg-slate-50 dark:bg-slate-800/50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        Stock
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        Price
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        Change
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        Score
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        Signals
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
                                {results.map((result) => (
                                    <tr key={result.symbol} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div>
                                                <div className="text-sm font-medium text-slate-900 dark:text-white">
                                                    {result.symbol}
                                                </div>
                                                <div className="text-sm text-slate-500 dark:text-slate-400">
                                                    {result.name}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-slate-900 dark:text-white font-medium">
                                                ₹{result.currentPrice.toFixed(2)}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className={`flex items-center text-sm font-medium ${result.priceChangePercent >= 0
                                                    ? 'text-green-600 dark:text-green-400'
                                                    : 'text-red-600 dark:text-red-400'
                                                }`}>
                                                {result.priceChangePercent >= 0 ? (
                                                    <ArrowUpRight className="h-4 w-4 mr-1" />
                                                ) : (
                                                    <ArrowDownRight className="h-4 w-4 mr-1" />
                                                )}
                                                {Math.abs(result.priceChangePercent).toFixed(2)}%
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="flex-1 bg-slate-200 dark:bg-slate-700 rounded-full h-2 mr-2">
                                                    <div
                                                        className={`h-2 rounded-full ${result.score >= 70 ? 'bg-green-500' :
                                                                result.score >= 50 ? 'bg-yellow-500' :
                                                                    'bg-red-500'
                                                            }`}
                                                        style={{ width: `${result.score}%` }}
                                                    />
                                                </div>
                                                <span className="text-sm font-medium text-slate-900 dark:text-white">
                                                    {result.score}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-wrap gap-1">
                                                {result.signals.slice(0, 2).map((signal, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                                                    >
                                                        {signal}
                                                    </span>
                                                ))}
                                                {result.signals.length > 2 && (
                                                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                                        +{result.signals.length - 2} more
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Empty State */}
            {!loading && !error && results.length === 0 && selectedPreset && (
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12">
                    <div className="text-center">
                        <BarChart3 className="mx-auto h-12 w-12 text-slate-400 dark:text-slate-600" />
                        <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-white">
                            No stocks found
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                            No stocks match the selected scanner criteria at this time.
                        </p>
                    </div>
                </div>
            )}

            {/* Initial State */}
            {!loading && !error && results.length === 0 && !selectedPreset && (
                <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 p-12">
                    <div className="text-center">
                        <TrendingUp className="mx-auto h-16 w-16 text-slate-400 dark:text-slate-600" />
                        <h3 className="mt-4 text-xl font-semibold text-slate-900 dark:text-white">
                            Select a Scanner
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                            Choose one of the preset scanners above to find stocks matching specific technical criteria.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
