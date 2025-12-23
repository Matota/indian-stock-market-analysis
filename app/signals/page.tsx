'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Minus, Loader2, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface TradingSignal {
    symbol: string;
    signal: 'BUY' | 'SELL' | 'HOLD';
    strength: 'STRONG' | 'MODERATE' | 'WEAK';
    confidence: number;
    reasons: string[];
    indicators: {
        rsi?: number;
        macd?: number;
        macdSignal?: number;
        sma20?: number;
        sma50?: number;
        sma200?: number;
        price: number;
    };
    timestamp: string;
}

const signalColors = {
    BUY: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
    SELL: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
    HOLD: 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800',
};

const strengthBadges = {
    STRONG: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    MODERATE: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    WEAK: 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400',
};

export default function SignalsPage() {
    const [buySignals, setBuySignals] = useState<TradingSignal[]>([]);
    const [sellSignals, setSellSignals] = useState<TradingSignal[]>([]);
    const [activeTab, setActiveTab] = useState<'buy' | 'sell'>('buy');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [expandedSignal, setExpandedSignal] = useState<string | null>(null);

    useEffect(() => {
        fetchSignals();
    }, []);

    const fetchSignals = async () => {
        setLoading(true);
        setError(null);

        try {
            const [buyResponse, sellResponse] = await Promise.all([
                fetch('/api/signals/top/buy?limit=20'),
                fetch('/api/signals/top/sell?limit=20'),
            ]);

            const buyData = await buyResponse.json();
            const sellData = await sellResponse.json();

            if (buyData.success) {
                setBuySignals(buyData.data.signals || []);
            }
            if (sellData.success) {
                setSellSignals(sellData.data.signals || []);
            }

            if (!buyData.success && !sellData.success) {
                setError('Failed to load signals');
            }
        } catch (err) {
            setError('Failed to connect to signals service');
            console.error('Signals error:', err);
        } finally {
            setLoading(false);
        }
    };

    const SignalIcon = ({ signal }: { signal: 'BUY' | 'SELL' | 'HOLD' }) => {
        if (signal === 'BUY') return <TrendingUp className="h-5 w-5" />;
        if (signal === 'SELL') return <TrendingDown className="h-5 w-5" />;
        return <Minus className="h-5 w-5" />;
    };

    const currentSignals = activeTab === 'buy' ? buySignals : sellSignals;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                    Trading Signals
                </h1>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                    AI-generated buy and sell signals based on technical analysis
                </p>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl border border-green-200 dark:border-green-800 p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-green-700 dark:text-green-300">Buy Signals</p>
                            <p className="text-3xl font-bold text-green-900 dark:text-green-100 mt-2">
                                {buySignals.length}
                            </p>
                        </div>
                        <TrendingUp className="h-12 w-12 text-green-600 dark:text-green-400" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 rounded-xl border border-red-200 dark:border-red-800 p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-red-700 dark:text-red-300">Sell Signals</p>
                            <p className="text-3xl font-bold text-red-900 dark:text-red-100 mt-2">
                                {sellSignals.length}
                            </p>
                        </div>
                        <TrendingDown className="h-12 w-12 text-red-600 dark:text-red-400" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-800 p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-blue-700 dark:text-blue-300">Last Updated</p>
                            <p className="text-lg font-semibold text-blue-900 dark:text-blue-100 mt-2">
                                Just now
                            </p>
                        </div>
                        <div className="h-3 w-3 bg-blue-500 rounded-full animate-pulse"></div>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-slate-200 dark:border-slate-800">
                <nav className="-mb-px flex space-x-8">
                    <button
                        onClick={() => setActiveTab('buy')}
                        className={`
              py-4 px-1 border-b-2 font-medium text-sm transition-colors
              ${activeTab === 'buy'
                                ? 'border-green-500 text-green-600 dark:text-green-400'
                                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:hover:text-slate-300 dark:hover:border-slate-700'
                            }
            `}
                    >
                        Buy Signals ({buySignals.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('sell')}
                        className={`
              py-4 px-1 border-b-2 font-medium text-sm transition-colors
              ${activeTab === 'sell'
                                ? 'border-red-500 text-red-600 dark:text-red-400'
                                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:hover:text-slate-300 dark:hover:border-slate-700'
                            }
            `}
                    >
                        Sell Signals ({sellSignals.length})
                    </button>
                </nav>
            </div>

            {/* Loading State */}
            {loading && (
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12">
                    <div className="flex flex-col items-center justify-center space-y-4">
                        <Loader2 className="h-12 w-12 text-blue-600 dark:text-blue-400 animate-spin" />
                        <div className="text-center">
                            <p className="text-lg font-medium text-slate-900 dark:text-white">
                                Loading signals...
                            </p>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                Analyzing market data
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
                                Error Loading Signals
                            </h3>
                            <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                                {error}
                            </p>
                            <button
                                onClick={fetchSignals}
                                className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                            >
                                Retry
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Signals List */}
            {!loading && !error && currentSignals.length > 0 && (
                <div className="space-y-4">
                    {currentSignals.map((signal) => {
                        const isExpanded = expandedSignal === signal.symbol;

                        return (
                            <div
                                key={signal.symbol}
                                className={`bg-white dark:bg-slate-900 rounded-xl border-2 overflow-hidden transition-all ${signalColors[signal.signal]}`}
                            >
                                <div className="p-6">
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-start space-x-4 flex-1">
                                            <div className={`p-3 rounded-lg ${signalColors[signal.signal]}`}>
                                                <SignalIcon signal={signal.signal} />
                                            </div>

                                            <div className="flex-1">
                                                <div className="flex items-center space-x-3 mb-2">
                                                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                                        {signal.symbol}
                                                    </h3>
                                                    <span className={`px-2 py-1 rounded-md text-xs font-medium ${strengthBadges[signal.strength]}`}>
                                                        {signal.strength}
                                                    </span>
                                                </div>

                                                <div className="flex items-center space-x-4 text-sm text-slate-600 dark:text-slate-400">
                                                    <span>Current Price: ₹{signal.indicators.price.toFixed(2)}</span>
                                                    <span>•</span>
                                                    <span>Confidence: {signal.confidence}%</span>
                                                </div>

                                                {/* Top Reasons */}
                                                <div className="mt-3 flex flex-wrap gap-2">
                                                    {signal.reasons.slice(0, 3).map((reason, idx) => (
                                                        <span
                                                            key={idx}
                                                            className="inline-flex items-center px-2 py-1 rounded-md text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                                                        >
                                                            {reason}
                                                        </span>
                                                    ))}
                                                    {signal.reasons.length > 3 && !isExpanded && (
                                                        <span className="inline-flex items-center px-2 py-1 rounded-md text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                                            +{signal.reasons.length - 3} more
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Confidence Score */}
                                        <div className="flex flex-col items-end space-y-2">
                                            <div className="text-right">
                                                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                                                    {signal.confidence}%
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    Confidence
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => setExpandedSignal(isExpanded ? null : signal.symbol)}
                                                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                            >
                                                {isExpanded ? (
                                                    <ChevronUp className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                                                ) : (
                                                    <ChevronDown className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Expanded Details */}
                                    {isExpanded && (
                                        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800">
                                            <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                                                All Reasons ({signal.reasons.length})
                                            </h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                {signal.reasons.map((reason, idx) => (
                                                    <div key={idx} className="flex items-start space-x-2">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 flex-shrink-0"></div>
                                                        <span className="text-sm text-slate-700 dark:text-slate-300">
                                                            {reason}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                                                {signal.indicators.rsi !== undefined && (
                                                    <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                                                        <div className="text-xs text-slate-500 dark:text-slate-400">RSI</div>
                                                        <div className="text-lg font-semibold text-slate-900 dark:text-white">
                                                            {signal.indicators.rsi.toFixed(2)}
                                                        </div>
                                                    </div>
                                                )}
                                                {signal.indicators.macd !== undefined && (
                                                    <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                                                        <div className="text-xs text-slate-500 dark:text-slate-400">MACD</div>
                                                        <div className="text-lg font-semibold text-slate-900 dark:text-white">
                                                            {signal.indicators.macd.toFixed(2)}
                                                        </div>
                                                    </div>
                                                )}
                                                {signal.indicators.sma50 !== undefined && (
                                                    <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                                                        <div className="text-xs text-slate-500 dark:text-slate-400">SMA 50</div>
                                                        <div className="text-lg font-semibold text-slate-900 dark:text-white">
                                                            ₹{signal.indicators.sma50.toFixed(2)}
                                                        </div>
                                                    </div>
                                                )}
                                                {signal.indicators.sma200 !== undefined && (
                                                    <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                                                        <div className="text-xs text-slate-500 dark:text-slate-400">SMA 200</div>
                                                        <div className="text-lg font-semibold text-slate-900 dark:text-white">
                                                            ₹{signal.indicators.sma200.toFixed(2)}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Empty State */}
            {!loading && !error && currentSignals.length === 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12">
                    <div className="text-center">
                        <SignalIcon signal={activeTab === 'buy' ? 'BUY' : 'SELL'} />
                        <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-white">
                            No {activeTab} signals available
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                            No {activeTab} signals have been generated at this time.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
