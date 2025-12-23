import prisma from '@/lib/db';
import { cache } from '@/lib/cache/redis';

/**
 * Scanner Criteria Interface
 */
export interface ScannerCriteria {
    // Price criteria
    minPrice?: number;
    maxPrice?: number;
    priceChangePercent?: { min?: number; max?: number };

    // Momentum indicators
    rsi?: { min?: number; max?: number };
    macd?: { bullish?: boolean; bearish?: boolean };

    // Trend indicators
    priceAboveSMA?: number[]; // e.g., [20, 50, 200]
    priceBelowSMA?: number[];
    goldenCross?: boolean; // SMA 50 crossed above SMA 200
    deathCross?: boolean; // SMA 50 crossed below SMA 200

    // Volatility
    bollingerBand?: 'upper' | 'middle' | 'lower' | 'breakout';
    atr?: { min?: number; max?: number };

    // Volume
    volumeSpike?: boolean; // Volume > 2x average
    obvRising?: boolean;

    // Sector filter
    sectors?: string[];

    // Limit and offset
    limit?: number;
    offset?: number;
}

/**
 * Scanner Result Interface
 */
export interface ScannerResult {
    symbol: string;
    name: string;
    sector: string | null;
    currentPrice: number;
    priceChange: number;
    priceChangePercent: number;
    volume: number;
    technicalIndicators: {
        rsi?: number;
        macd?: number;
        sma20?: number;
        sma50?: number;
        sma200?: number;
        bollingerUpper?: number;
        bollingerLower?: number;
        atr?: number;
        volumeMA?: number;
    };
    score: number; // Composite score (0-100)
    signals: string[]; // List of matching signals
}

/**
 * Momentum Scanner Service
 * Scans stocks based on technical criteria
 */
export class ScannerService {
    /**
     * Scan stocks based on criteria
     */
    async scanStocks(criteria: ScannerCriteria): Promise<ScannerResult[]> {
        const cacheKey = `scanner:${JSON.stringify(criteria)}`;
        const cached = await cache.get<ScannerResult[]>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            // Get all active stocks with their latest indicators
            const stocks = await prisma.stock.findMany({
                where: {
                    isActive: true,
                    ...(criteria.sectors && criteria.sectors.length > 0 && {
                        sector: { in: criteria.sectors }
                    })
                },
                include: {
                    priceData: {
                        where: { timeframe: '1day' },
                        orderBy: { timestamp: 'desc' },
                        take: 2, // Current and previous for change calculation
                    },
                    technicalIndicators: {
                        where: { timeframe: '1day' },
                        orderBy: { timestamp: 'desc' },
                        take: 1,
                    },
                },
                take: 2000, // Max stocks to scan
            });

            const results: ScannerResult[] = [];

            for (const stock of stocks) {
                if (stock.priceData.length === 0 || stock.technicalIndicators.length === 0) {
                    continue;
                }

                const latestPrice = stock.priceData[0];
                const prevPrice = stock.priceData[1];
                const indicator = stock.technicalIndicators[0];

                // Calculate price change
                const priceChange = prevPrice
                    ? latestPrice.close - prevPrice.close
                    : 0;
                const priceChangePercent = prevPrice
                    ? (priceChange / prevPrice.close) * 100
                    : 0;

                // Apply filters
                const signals: string[] = [];
                let score = 50; // Base score

                // Price filters
                if (criteria.minPrice && latestPrice.close < criteria.minPrice) continue;
                if (criteria.maxPrice && latestPrice.close > criteria.maxPrice) continue;

                if (criteria.priceChangePercent) {
                    if (criteria.priceChangePercent.min && priceChangePercent < criteria.priceChangePercent.min) continue;
                    if (criteria.priceChangePercent.max && priceChangePercent > criteria.priceChangePercent.max) continue;
                }

                // RSI filter
                if (criteria.rsi && indicator.rsi !== null) {
                    if (criteria.rsi.min && indicator.rsi < criteria.rsi.min) continue;
                    if (criteria.rsi.max && indicator.rsi > criteria.rsi.max) continue;

                    if (indicator.rsi > 70) {
                        signals.push('Overbought (RSI > 70)');
                        score -= 10;
                    } else if (indicator.rsi < 30) {
                        signals.push('Oversold (RSI < 30)');
                        score += 15;
                    } else if (indicator.rsi >= 40 && indicator.rsi <= 60) {
                        signals.push('Neutral RSI');
                        score += 5;
                    }
                }

                // MACD filter
                if (criteria.macd && indicator.macd !== null && indicator.macdSignal !== null) {
                    const isBullish = indicator.macd > indicator.macdSignal;
                    const isBearish = indicator.macd < indicator.macdSignal;

                    if (criteria.macd.bullish && !isBullish) continue;
                    if (criteria.macd.bearish && !isBearish) continue;

                    if (isBullish) {
                        signals.push('Bullish MACD');
                        score += 10;
                    } else if (isBearish) {
                        signals.push('Bearish MACD');
                        score -= 10;
                    }
                }

                // SMA filters
                if (criteria.priceAboveSMA) {
                    for (const period of criteria.priceAboveSMA) {
                        const smaKey = `sma${period}` as keyof typeof indicator;
                        const smaValue = indicator[smaKey];

                        if (typeof smaValue === 'number' && latestPrice.close <= smaValue) {
                            continue;
                        }
                        signals.push(`Price > SMA${period}`);
                        score += 5;
                    }
                }

                if (criteria.priceBelowSMA) {
                    for (const period of criteria.priceBelowSMA) {
                        const smaKey = `sma${period}` as keyof typeof indicator;
                        const smaValue = indicator[smaKey];

                        if (typeof smaValue === 'number' && latestPrice.close >= smaValue) {
                            continue;
                        }
                        signals.push(`Price < SMA${period}`);
                        score -= 5;
                    }
                }

                // Golden/Death Cross
                if (criteria.goldenCross && indicator.sma50 !== null && indicator.sma200 !== null) {
                    if (indicator.sma50 > indicator.sma200) {
                        signals.push('Golden Cross');
                        score += 20;
                    }
                }

                if (criteria.deathCross && indicator.sma50 !== null && indicator.sma200 !== null) {
                    if (indicator.sma50 < indicator.sma200) {
                        signals.push('Death Cross');
                        score -= 20;
                    }
                }

                // Bollinger Bands
                if (criteria.bollingerBand && indicator.bollingerUpper && indicator.bollingerLower) {
                    if (criteria.bollingerBand === 'upper' && latestPrice.close >= indicator.bollingerUpper) {
                        signals.push('At Upper Bollinger Band');
                        score -= 5;
                    } else if (criteria.bollingerBand === 'lower' && latestPrice.close <= indicator.bollingerLower) {
                        signals.push('At Lower Bollinger Band');
                        score += 10;
                    } else if (criteria.bollingerBand === 'breakout') {
                        if (latestPrice.close > indicator.bollingerUpper) {
                            signals.push('Breakout Above BB');
                            score += 15;
                        }
                    }
                }

                // Volume spike
                if (criteria.volumeSpike && indicator.volumeMA) {
                    const currentVolume = Number(latestPrice.volume);
                    if (currentVolume > indicator.volumeMA * 2) {
                        signals.push('Volume Spike (2x)');
                        score += 10;
                    }
                }

                // OBV rising
                if (criteria.obvRising && indicator.obv) {
                    // Would need previous OBV to check this - simplified here
                    signals.push('OBV Trend');
                    score += 5;
                }

                // Cap score between 0-100
                score = Math.max(0, Math.min(100, score));

                // Only include if we have at least one signal
                if (signals.length > 0) {
                    results.push({
                        symbol: stock.symbol,
                        name: stock.name,
                        sector: stock.sector,
                        currentPrice: latestPrice.close,
                        priceChange,
                        priceChangePercent,
                        volume: Number(latestPrice.volume),
                        technicalIndicators: {
                            rsi: indicator.rsi || undefined,
                            macd: indicator.macd || undefined,
                            sma20: indicator.sma20 || undefined,
                            sma50: indicator.sma50 || undefined,
                            sma200: indicator.sma200 || undefined,
                            bollingerUpper: indicator.bollingerUpper || undefined,
                            bollingerLower: indicator.bollingerLower || undefined,
                            atr: indicator.atr || undefined,
                            volumeMA: indicator.volumeMA || undefined,
                        },
                        score,
                        signals,
                    });
                }
            }

            // Sort by score descending
            results.sort((a, b) => b.score - a.score);

            // Apply limit and offset
            const offset = criteria.offset || 0;
            const limit = criteria.limit || 50;
            const paginatedResults = results.slice(offset, offset + limit);

            // Cache for 5 minutes
            await cache.set(cacheKey, paginatedResults, 300);

            return paginatedResults;
        } catch (error) {
            console.error('Scanner error:', error);
            throw error;
        }
    }

    /**
     * Predefined scanner: Momentum Breakout
     */
    async momentumBreakout(): Promise<ScannerResult[]> {
        return this.scanStocks({
            rsi: { min: 50, max: 75 },
            macd: { bullish: true },
            priceAboveSMA: [20, 50],
            volumeSpike: true,
            limit: 20,
        });
    }

    /**
     * Predefined scanner: Oversold Bounce
     */
    async oversoldBounce(): Promise<ScannerResult[]> {
        return this.scanStocks({
            rsi: { max: 35 },
            bollingerBand: 'lower',
            limit: 20,
        });
    }

    /**
     * Predefined scanner: Strong Uptrend
     */
    async strongUptrend(): Promise<ScannerResult[]> {
        return this.scanStocks({
            priceAboveSMA: [20, 50, 200],
            goldenCross: true,
            rsi: { min: 45, max: 70 },
            limit: 20,
        });
    }

    /**
     * Predefined scanner: Trend Reversal
     */
    async trendReversal(): Promise<ScannerResult[]> {
        return this.scanStocks({
            rsi: { min: 30, max: 50 },
            macd: { bullish: true },
            volumeSpike: true,
            limit: 20,
        });
    }
}

export const scannerService = new ScannerService();
export default scannerService;
