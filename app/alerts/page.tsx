'use client';

import { Bell, Plus } from 'lucide-react';

export default function AlertsPage() {
    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                        Alerts
                    </h1>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        Set up price and indicator alerts for your stocks
                    </p>
                </div>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2">
                    <Plus className="h-4 w-4" />
                    <span>Create Alert</span>
                </button>
            </div>

            {/* Coming Soon */}
            <div className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl border border-blue-200 dark:border-blue-800 p-12">
                <div className="text-center">
                    <Bell className="mx-auto h-16 w-16 text-blue-600 dark:text-blue-400" />
                    <h3 className="mt-4 text-xl font-semibold text-slate-900 dark:text-white">
                        Alerts System Coming Soon
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                        We're building a powerful alerts system that will notify you via email when stocks hit your price targets or technical indicators trigger.
                    </p>
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
                        <div className="bg-white dark:bg-slate-900 rounded-lg p-4 text-left">
                            <h4 className="font-semibold text-slate-900 dark:text-white mb-2">Price Alerts</h4>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                Get notified when a stock reaches your target price
                            </p>
                        </div>
                        <div className="bg-white dark:bg-slate-900 rounded-lg p-4 text-left">
                            <h4 className="font-semibold text-slate-900 dark:text-white mb-2">Indicator Alerts</h4>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                Alerts based on RSI, MACD, and other technical indicators
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
