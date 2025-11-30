'use client';

import { useEffect, useState } from 'react';

interface InitStatus {
  stockCount: number;
  sectorCount: number;
  hasPriceData: boolean;
  isInitialized: boolean;
}

export default function Home() {
  const [status, setStatus] = useState<InitStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(false);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const response = await fetch('/api/admin/init-db');
      const data = await response.json();

      if (data.success) {
        setStatus(data.data);
      }
    } catch (error) {
      console.error('Error checking status:', error);
    } finally {
      setLoading(false);
    }
  };

  const initializeDatabase = async (mode: 'quick' | 'stocks-only') => {
    setInitializing(true);

    try {
      const response = await fetch(`/api/admin/init-db?mode=${mode}`, {
        method: 'POST',
      });

      const data = await response.json();

      if (data.success) {
        alert('Database initialized successfully!');
        checkStatus();
      } else {
        alert('Initialization failed: ' + data.error);
      }
    } catch (error) {
      console.error('Error initializing database:', error);
      alert('Initialization failed. Check console for details.');
    } finally {
      setInitializing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="max-w-7xl mx-auto p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-5xl font-bold mb-3 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Indian Stock Market Analysis
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400">
            Comprehensive analysis platform for NSE/BSE stocks
          </p>
        </div>

        {/* Status Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 mb-6">
          <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
            <span className="text-3xl">📊</span>
            Database Status
          </h2>

          {loading ? (
            <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
              Checking status...
            </div>
          ) : status ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                  <div className="text-sm text-blue-600 dark:text-blue-400 font-medium mb-1">
                    Stocks
                  </div>
                  <div className="text-3xl font-bold text-blue-700 dark:text-blue-300">
                    {status.stockCount.toLocaleString()}
                  </div>
                </div>

                <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
                  <div className="text-sm text-purple-600 dark:text-purple-400 font-medium mb-1">
                    Sectors
                  </div>
                  <div className="text-3xl font-bold text-purple-700 dark:text-purple-300">
                    {status.sectorCount}
                  </div>
                </div>

                <div className={`${status.hasPriceData
                    ? 'bg-green-50 dark:bg-green-900/20'
                    : 'bg-orange-50 dark:bg-orange-900/20'
                  } rounded-lg p-4`}>
                  <div className={`text-sm font-medium mb-1 ${status.hasPriceData
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-orange-600 dark:text-orange-400'
                    }`}>
                    Historical Data
                  </div>
                  <div className={`text-3xl font-bold ${status.hasPriceData
                      ? 'text-green-700 dark:text-green-300'
                      : 'text-orange-700 dark:text-orange-300'
                    }`}>
                    {status.hasPriceData ? '✓' : '✗'}
                  </div>
                </div>
              </div>

              <div className={`mt-6 p-4 rounded-lg ${status.isInitialized
                  ? 'bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700'
                  : 'bg-yellow-100 dark:bg-yellow-900/30 border border-yellow-300 dark:border-yellow-700'
                }`}>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">
                    {status.isInitialized ? '✅' : '⚠️'}
                  </span>
                  <span className={`font-semibold ${status.isInitialized
                      ? 'text-green-800 dark:text-green-200'
                      : 'text-yellow-800 dark:text-yellow-200'
                    }`}>
                    {status.isInitialized
                      ? 'Database is initialized and ready!'
                      : 'Database needs initialization'}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-red-600 dark:text-red-400">
              Failed to load status
            </div>
          )}
        </div>

        {/* Initialization Actions */}
        {!loading && status && !status.isInitialized && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 mb-6">
            <h2 className="text-2xl font-semibold mb-4">Initialize Database</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Choose an initialization mode to populate the database with stock data.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => initializeDatabase('quick')}
                disabled={initializing}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-4 px-6 rounded-lg transition-colors"
              >
                {initializing ? 'Initializing...' : 'Quick Init (10 stocks)'}
              </button>

              <button
                onClick={() => initializeDatabase('stocks-only')}
                disabled={initializing}
                className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-semibold py-4 px-6 rounded-lg transition-colors"
              >
                {initializing ? 'Initializing...' : 'Sync All Stocks Only'}
              </button>
            </div>

            <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-sm text-blue-800 dark:text-blue-200">
                <strong>Note:</strong> For full initialization with all ~2000 stocks and 2 years of historical data,
                use the command line: <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">npm run init-db:full</code>
              </p>
            </div>
          </div>
        )}

        {/* Features Overview */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8">
          <h2 className="text-2xl font-semibold mb-6">Platform Features</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="text-3xl mb-2">📈</div>
              <h3 className="font-semibold mb-2">Technical Analysis</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                15+ indicators, multi-timeframe charts, momentum scanner
              </p>
            </div>

            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="text-3xl mb-2">💼</div>
              <h3 className="font-semibold mb-2">Fundamental Analysis</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Financial ratios, health scoring, peer comparison
              </p>
            </div>

            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="text-3xl mb-2">🔔</div>
              <h3 className="font-semibold mb-2">Real-Time Alerts</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Price alerts, technical signals, email notifications
              </p>
            </div>

            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="text-3xl mb-2">📊</div>
              <h3 className="font-semibold mb-2">Market Overview</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Indices, top movers, market breadth indicators
              </p>
            </div>

            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="text-3xl mb-2">🎯</div>
              <h3 className="font-semibold mb-2">Stock Screener</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Advanced filtering, custom watchlists, export results
              </p>
            </div>

            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="text-3xl mb-2">📉</div>
              <h3 className="font-semibold mb-2">Historical Data</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                2 years of OHLCV data, multiple timeframes
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>
            Data Source: NSE Official APIs (15-minute delayed) • Educational purposes only • Not financial advice
          </p>
        </div>
      </div>
    </div>
  );
}
