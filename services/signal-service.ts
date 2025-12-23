import prisma from '@/lib/db';
import { cache } from '@/lib/cache/redis';

/**
 * Signal Types
 */
export type SignalType = 'BUY' | 'SELL' | 'HOLD';
export type SignalStrength = 'STRONG' | 'MODERATE' | 'WEAK';

/**
 * Trading Signal Interface
 */
export interface TradingSignal {
    symbol: string;
    signal: SignalType;
    strength: SignalStrength;
    confidence: number; // 0-100
    reasons: string[];
    technicalIndicators: {
        rsi?: number;
        macd?: number;
        macdSignal?: number;
        sma20?: number;
        sma50?: number;
        sma200?: number;
        price: number;
    };
    timestamp: Date;
}

/**
 * Signal Generation Service
 * Generates buy/sell/hold signals based on technical indicators
 */
export class SignalService {
    /**
     * Generate signal for a single stock
     */
    async generateSignal(symbol: string): Promise<TradingSignal | null> {
        const cacheKey = `signal:${symbol}`;
        const cached = await cache.get<TradingSignal>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            const stock = await prisma.stock.findUnique({
                where: { symbol },
                include: {
                    priceData: {
                        where: { timeframe: '1day' },
                        orderBy: { timestamp: 'desc' },
                        take: 1,
                    },
                    technicalIndicators: {
                        where: { timeframe: '1day' },
                        orderBy: { timestamp: 'desc' },
                        take: 1,
                    },
                },
            });

            if (!stock || stock.priceData.length === 0 || stock.technicalIndicators.length === 0) {
                return null;
            }

            const price = stock.priceData[0];
            const indicator = stock.technicalIndicators[0];

            const reasons: string[] = [];
            let buyScore = 0;
            let sellScore = 0;

            // RSI Analysis
            if (indicator.rsi !== null) {
                if (indicator.rsi < 30) {
                    buyScore += 25;
                    reasons.push('RSI Oversold (<30)');
                } else if (indicator.rsi > 70) {
                    sellScore += 25;
                    reasons.push('RSI Overbought (>70)');
                } else if (indicator.rsi >= 40 && indicator.rsi <= 60) {
                    reasons.push('RSI Neutral (40-60)');
                }
            }

            // MACD Analysis
            if (indicator.macd !== null && indicator.macdSignal !== null) {
                const macdDiff = indicator.macd - indicator.macdSignal;

                if (macdDiff > 0 && indicator.macd > 0) {
                    buyScore += 20;
                    reasons.push('Bullish MACD Crossover');
                } else if (macdDiff < 0 && indicator.macd < 0) {
                    sellScore += 20;
                    reasons.push('Bearish MACD Crossover');
                }
            }

            // Moving Average Analysis
            const currentPrice = price.close;

            // Price vs SMA20
            if (indicator.sma20 !== null) {
                if (currentPrice > indicator.sma20) {
                    buyScore += 10;
                    reasons.push('Price > SMA20 (Short-term Bullish)');
                } else {
                    sellScore += 10;
                    reasons.push('Price < SMA20 (Short-term Bearish)');
                }
            }

            // Price vs SMA50
            if (indicator.sma50 !== null) {
                if (currentPrice > indicator.sma50) {
                    buyScore += 15;
                    reasons.push('Price > SMA50 (Medium-term Bullish)');
                } else {
                    sellScore += 15;
                    reasons.push('Price < SMA50 (Medium-term Bearish)');
                }
            }

            // Price vs SMA200
            if (indicator.sma200 !== null) {
                if (currentPrice > indicator.sma200) {
                    buyScore += 20;
                    reasons.push('Price > SMA200 (Long-term Bullish)');
                } else {
                    sellScore += 20;
                    reasons.push('Price < SMA200 (Long-term Bearish)');
                }
            }

            // Golden Cross / Death Cross
            if (indicator.sma50 !== null && indicator.sma200 !== null) {
                if (indicator.sma50 > indicator.sma200) {
                    buyScore += 25;
                    reasons.push('Golden Cross (SMA50 > SMA200)');
                } else {
                    sellScore += 25;
                    reasons.push('Death Cross (SMA50 < SMA200)');
                }
            }

            // Bollinger Bands Analysis
            if (indicator.bollingerUpper !== null && indicator.bollingerLower !== null && indicator.bollingerMiddle !== null) {
                if (currentPrice <= indicator.bollingerLower) {
                    buyScore += 20;
                    reasons.push('Price at Lower Bollinger Band');
                } else if (currentPrice >= indicator.bollingerUpper) {
                    sellScore += 20;
                    reasons.push('Price at Upper Bollinger Band');
                }
            }

            // Volume Analysis
            if (indicator.volumeMA !== null) {
                const currentVolume = Number(price.volume);
                if (currentVolume > indicator.volumeMA * 1.5) {
                    if (buyScore > sellScore) {
                        buyScore += 10;
                        reasons.push('High Volume Confirms Bullish Trend');
                    } else {
                        sellScore += 10;
                        reasons.push('High Volume Confirms Bearish Trend');
                    }
                }
            }

            // Determine signal
            let signal: SignalType;
            let strength: SignalStrength;
            let confidence: number;

            const scoreDiff = Math.abs(buyScore - sellScore);
            const maxScore = Math.max(buyScore, sellScore);

            if (buyScore > sellScore + 20) {
                signal = 'BUY';
                confidence = Math.min(100, (buyScore / 150) * 100);

                if (scoreDiff >= 50) strength = 'STRONG';
                else if (scoreDiff >= 30) strength = 'MODERATE';
                else strength = 'WEAK';
            } else if (sellScore > buyScore + 20) {
                signal = 'SELL';
                confidence = Math.min(100, (sellScore / 150) * 100);

                if (scoreDiff >= 50) strength = 'STRONG';
                else if (scoreDiff >= 30) strength = 'MODERATE';
                else strength = 'WEAK';
            } else {
                signal = 'HOLD';
                strength = 'WEAK';
                confidence = 50;
                reasons.push('Mixed signals, no clear trend');
            }

            const tradingSignal: TradingSignal = {
                symbol,
                signal,
                strength,
                confidence: Math.round(confidence),
                reasons,
                technicalIndicators: {
                    rsi: indicator.rsi || undefined,
                    macd: indicator.macd || undefined,
                    macdSignal: indicator.macdSignal || undefined,
                    sma20: indicator.sma20 || undefined,
                    sma50: indicator.sma50 || undefined,
                    sma200: indicator.sma200 || undefined,
                    price: currentPrice,
                },
                timestamp: new Date(),
            };

            // Cache for 15 minutes
            await cache.set(cacheKey, tradingSignal, 900);

            return tradingSignal;
        } catch (error) {
            console.error(`Error generating signal for ${symbol}:`, error);
            return null;
        }
    }

    /**
     * Generate signals for multiple stocks
     */
    async generateBatchSignals(symbols: string[]): Promise<TradingSignal[]> {
        const signals: TradingSignal[] = [];

        for (const symbol of symbols) {
            const signal = await this.generateSignal(symbol);
            if (signal) {
                signals.push(signal);
            }
        }

        return signals;
    }

    /**
     * Get top buy signals
     */
    async getTopBuySignals(limit: number = 20): Promise<TradingSignal[]> {
        const cacheKey = `signals:top-buy:${limit}`;
        const cached = await cache.get<TradingSignal[]>(cacheKey);

        if (cached) {
            return cached;
        }

        // Get all stocks with indicators
        const stocks = await prisma.stock.findMany({
            where: { isActive: true },
            select: { symbol: true },
            take: 500, // Limit to avoid overwhelming
        });

        const allSignals: TradingSignal[] = [];

        for (const stock of stocks) {
            const signal = await this.generateSignal(stock.symbol);
            if (signal && signal.signal === 'BUY') {
                allSignals.push(signal);
            }
        }

        // Sort by confidence descending
        allSignals.sort((a, b) => b.confidence - a.confidence);

        const topSignals = allSignals.slice(0, limit);

        // Cache for 10 minutes
        await cache.set(cacheKey, topSignals, 600);

        return topSignals;
    }

    /**
     * Get top sell signals
     */
    async getTopSellSignals(limit: number = 20): Promise<TradingSignal[]> {
        const cacheKey = `signals:top-sell:${limit}`;
        const cached = await cache.get<TradingSignal[]>(cacheKey);

        if (cached) {
            return cached;
        }

        const stocks = await prisma.stock.findMany({
            where: { isActive: true },
            select: { symbol: true },
            take: 500,
        });

        const allSignals: TradingSignal[] = [];

        for (const stock of stocks) {
            const signal = await this.generateSignal(stock.symbol);
            if (signal && signal.signal === 'SELL') {
                allSignals.push(signal);
            }
        }

        allSignals.sort((a, b) => b.confidence - a.confidence);

        const topSignals = allSignals.slice(0, limit);

        await cache.set(cacheKey, topSignals, 600);

        return topSignals;
    }
}

export const signalService = new SignalService();
export default signalService;
