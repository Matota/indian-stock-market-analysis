'use client';

import { useState } from 'react';
import { Filter, TrendingUp, DollarSign, PieChart, AlertCircle, Loader2, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface ScreenerResult {
  symbol: string;
  name: string;
  sector: string | null;
  currentPrice: number;
  marketCap: number | null;
  fundamentals: {
    pe?: number;
    pb?: number;
    roe?: number;
    roce?: number;
    debtToEquity?: number;
    dividendYield?: number;
  };
  healthScore?: number;
  healthGrade?: string;
}

const presets = [
  {
    id: 'quality',
    name: 'Quality Stocks',
    description: 'High ROE, ROCE, low debt, strong financial health',
    icon: TrendingUp,
    color: 'blue',
    gradient: 'from-blue-500 to-indigo-500',
  },
  {
    id: 'growth',
    name: 'Growth Stocks',
    description: 'High sales and profit growth',
    icon: ArrowUpRight,
    color: 'green',
    gradient: 'from-green-500 to-emerald-500',
  },
  {
    id: 'value',
    name: 'Value Stocks',
    description: 'Low P/E, P/B with good fundamentals',
    icon: DollarSign,
    color: 'purple',
    gradient: 'from-purple-500 to-pink-500',
  },
  {
    id: 'dividend',
    name: 'Dividend Stocks',
    description: 'High dividend yield with financial stability',
    icon: PieChart,
    color: 'orange',
    gradient: 'from-orange-500 to-red-500',
  },
];

export default function ScreenerPage() {
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [results, setResults] = useState<ScreenerResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runScreener = async (presetId: string) => {
    setSelectedPreset(presetId);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/screener/preset/${presetId}`);
      const data = await response.json();

      if (data.success) {
        setResults(data.data.results);
      } else {
        setError(data.error || 'Failed to run screener');
      }
    } catch (err) {
      setError('Failed to connect to screener service');
      console.error('Screener error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number | null | undefined, decimals: number = 2): string => {
    if (num === null || num === undefined) return '-';
    return num.toFixed(decimals);
  };

  const formatMarketCap = (marketCap: number | null): string => {
    if (!marketCap) return '-';
    if (marketCap >= 1e5) return `₹${(marketCap / 1e5).toFixed(2)}L Cr`;
    if (marketCap >= 1e3) return `₹${(marketCap / 1e3).toFixed(2)}K Cr`;
    return `₹${marketCap.toFixed(2)} Cr`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          Stock Screener
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Find quality stocks based on fundamental analysis
        </p>
      </div>

      {/* Preset Screeners */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {presets.map((preset) => {
          const Icon = preset.icon;
          const isSelected = selectedPreset === preset.id;

          return (
            <button
              key={preset.id}
              onClick={() => runScreener(preset.id)}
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
                Screening stocks...
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Analyzing fundamental metrics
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
                Screener Error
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
              Screener Results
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
                    Price / MCap
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    P/E / P/B
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    ROE / ROCE
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Health Score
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
                        <div className="text-sm text-slate-500 dark:text-slate-400 truncate max-w-xs">
                          {result.name}
                        </div>
                        {result.sector && (
                          <div className="text-xs text-slate-400 dark:text-slate-500">
                            {result.sector}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-900 dark:text-white font-medium">
                        ₹{formatNumber(result.currentPrice)}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {formatMarketCap(result.marketCap)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-900 dark:text-white">
                        {formatNumber(result.fundamentals.pe)} / {formatNumber(result.fundamentals.pb)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-900 dark:text-white">
                        {formatNumber(result.fundamentals.roe)}% / {formatNumber(result.fundamentals.roce)}%
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {result.healthScore !== undefined ? (
                        <div className="flex items-center space-x-2">
                          <div className="flex-1 bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${
                                result.healthScore >= 70 ? 'bg-green-500' :
                                result.healthScore >= 50 ? 'bg-yellow-500' :
                                'bg-red-500'
                              }`}
                              style={{ width: `${result.healthScore}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium text-slate-900 dark:text-white min-w-[3rem]">
                            {result.healthScore} ({result.healthGrade})
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-slate-400">-</span>
                      )}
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
            <Filter className="mx-auto h-12 w-12 text-slate-400 dark:text-slate-600" />
            <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-white">
              No stocks found
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              No stocks match the selected screener criteria at this time.
            </p>
          </div>
        </div>
      )}

      {/* Initial State */}
      {!loading && !error && results.length === 0 && !selectedPreset && (
        <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 p-12">
          <div className="text-center">
            <Filter className="mx-auto h-16 w-16 text-slate-400 dark:text-slate-600" />
            <h3 className="mt-4 text-xl font-semibold text-slate-900 dark:text-white">
              Select a Screener
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Choose one of the preset screeners above to find quality stocks based on fundamental analysis.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
