'use client';

import { useState } from 'react';
import { BookMarked, Plus, Trash2, TrendingUp, TrendingDown } from 'lucide-react';

export default function WatchlistPage() {
    const [watchlistItems] = useState<any[]>([]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                        My Watchlist
                    </h1>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        Track your favorite stocks and get real-time updates
                    </p>
                </div>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2">
                    <Plus className="h-4 w-4" />
                    <span>Add Stock</span>
                </button>
            </div>

            {/* Empty State */}
            {watchlistItems.length === 0 && (
                <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 p-12">
                    <div className="text-center">
                        <BookMarked className="mx-auto h-16 w-16 text-slate-400 dark:text-slate-600" />
                        <h3 className="mt-4 text-xl font-semibold text-slate-900 dark:text-white">
                            Your watchlist is empty
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                            Start adding stocks to your watchlist to track their performance and get real-time updates.
                        </p>
                        <button className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center space-x-2 mx-auto">
                            <Plus className="h-5 w-5" />
                            <span>Add Your First Stock</span>
                        </button>
                    </div>
                </div>
            )}

            {/* Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mb-4">
                        <TrendingUp className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                        Real-Time Tracking
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        Monitor price movements and get instant updates on your watched stocks.
                    </p>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
                    <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center mb-4">
                        <BookMarked className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                        Custom Lists
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        Organize stocks into multiple watchlists based on your strategy.
                    </p>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
                    <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center mb-4">
                        <TrendingDown className="h-6 w-6 text-green-600 dark:text-green-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                        Smart Alerts
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        Set price alerts and get notified when stocks hit your targets.
                    </p>
                </div>
            </div>
        </div>
    );
}
