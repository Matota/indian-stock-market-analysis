/**
 * Indicator Service - Calculate and cache technical indicators
 */

import prisma from '@/lib/db';
import { cache } from '@/lib/cache/redis';
import { calculateRSI, calculateMACD } from '@/lib/indicators/momentum';
import { calculateSMA, calculateEMA, calculateVWAP } from '@/lib/indicators/trend';
import { calculateBollingerBands, calculateATR } from '@/lib/indicators/volatility';
import { calculateOBV, calculateCMF, calculateVolumeMA } from '@/lib/indicators/volume';

interface IndicatorData {
    rsi?: number;
    macd?: number;
    macdSignal?: number;
    macdHist?: number;
    sma20?: number;
    sma50?: number;
    sma200?: number;
    ema20?: number;
    ema50?: number;
    vwap?: number;
    bollingerUpper?: number;
    bollingerMiddle?: number;
    bollingerLower?: number;
    atr?: number;
    volumeMA?: number;
    obv?: number;
    cmf?: number;
}

export class IndicatorService {
    /**
     * Calculate all indicators for a stock
     */
    async calculateIndicators(
        symbol: string,
        timeframe: string = '1day'
    ): Promise<IndicatorData[]> {
        try {
            const stock = await prisma.stock.findUnique({
                where: { symbol },
            });

            if (!stock) {
                throw new Error(`Stock ${symbol} not found`);
            }

            // Fetch price data (need enough data for longest indicator period)
            const priceData = await prisma.priceData.findMany({
                where: {
                    stockId: stock.id,
                    timeframe,
                },
                orderBy: { timestamp: 'asc' },
                take: 300, // Enough for 200-day SMA + buffer
            });

            if (priceData.length < 50) {
                console.log(`Not enough data for ${symbol} (${priceData.length} points)`);
                return [];
            }

            // Extract price arrays
            const closes = priceData.map(d => d.close);
            const highs = priceData.map(d => d.high);
            const lows = priceData.map(d => d.low);
            const volumes = priceData.map(d => Number(d.volume));
            const timestamps = priceData.map(d => d.timestamp);

            // Prepare data for VWAP, ATR, etc.
            const ohlcv = priceData.map(d => ({
                close: d.close,
                high: d.high,
                low: d.low,
                volume: Number(d.volume),
                timestamp: d.timestamp,
            }));

            // Calculate all indicators
            const rsi = calculateRSI(closes, 14);
            const macd = calculateMACD(closes);
            const sma20 = calculateSMA(closes, 20);
            const sma50 = calculateSMA(closes, 50);
            const sma200 = calculateSMA(closes, 200);
            const ema20 = calculateEMA(closes, 20);
            const ema50 = calculateEMA(closes, 50);
            const vwap = calculateVWAP(ohlcv);
            const bb = calculateBollingerBands(closes, 20, 2);
            const atr = calculateATR(ohlcv, 14);
            const volumeMA = calculateVolumeMA(volumes, 20);
            const obv = calculateOBV(ohlcv);
            const cmf = calculateCMF(ohlcv, 20);

            // Combine all indicators into result array
            const results: IndicatorData[] = [];
            const dataLength = priceData.length;

            for (let i = 0; i < dataLength; i++) {
                const indicators: IndicatorData = {};

                // Add indicators if available for this index
                if (i >= 14 && rsi[i - 14] !== undefined) indicators.rsi = rsi[i - 14];
                if (i >= 25 && macd.macd[i - 25] !== undefined) {
                    indicators.macd = macd.macd[i - 25];
                    indicators.macdSignal = macd.signal[i - 25];
                    indicators.macdHist = macd.histogram[i - 25];
                }
                if (i >= 19 && sma20[i - 19] !== undefined) indicators.sma20 = sma20[i - 19];
                if (i >= 49 && sma50[i - 49] !== undefined) indicators.sma50 = sma50[i - 49];
                if (i >= 199 && sma200[i - 199] !== undefined) indicators.sma200 = sma200[i - 199];
                if (i >= 19 && ema20[i - 19] !== undefined) indicators.ema20 = ema20[i - 19];
                if (i >= 49 && ema50[i - 49] !== undefined) indicators.ema50 = ema50[i - 49];
                if (vwap[i] !== undefined && !isNaN(vwap[i])) indicators.vwap = vwap[i];
                if (i >= 19 && bb.upper[i - 19] !== undefined) {
                    indicators.bollingerUpper = bb.upper[i - 19];
                    indicators.bollingerMiddle = bb.middle[i - 19];
                    indicators.bollingerLower = bb.lower[i - 19];
                }
                if (i >= 14 && atr[i - 14] !== undefined) indicators.atr = atr[i - 14];
                if (i >= 19 && volumeMA[i - 19] !== undefined) indicators.volumeMA = volumeMA[i - 19];
                if (obv[i] !== undefined) indicators.obv = obv[i];
                if (i >= 19 && cmf[i - 19] !== undefined) indicators.cmf = cmf[i - 19];

                results.push(indicators);
            }

            return results;
        } catch (error) {
            console.error(`Error calculating indicators for ${symbol}:`, error);
            throw error;
        }
    }

    /**
     * Calculate and store indicators in database
     */
    async storeIndicators(symbol: string, timeframe: string = '1day'): Promise<number> {
        try {
            const stock = await prisma.stock.findUnique({
                where: { symbol },
            });

            if (!stock) {
                throw new Error(`Stock ${symbol} not found`);
            }

            const priceData = await prisma.priceData.findMany({
                where: {
                    stockId: stock.id,
                    timeframe,
                },
                orderBy: { timestamp: 'asc' },
            });

            const indicators = await this.calculateIndicators(symbol, timeframe);

            let storedCount = 0;

            for (let i = 0; i < Math.min(priceData.length, indicators.length); i++) {
                const price = priceData[i];
                const indicator = indicators[i];

                // Only store if we have at least some indicators
                if (Object.keys(indicator).length === 0) {
                    continue;
                }

                try {
                    await prisma.technicalIndicator.upsert({
                        where: {
                            stockId_timeframe_timestamp: {
                                stockId: stock.id,
                                timeframe,
                                timestamp: price.timestamp,
                            },
                        },
                        update: indicator,
                        create: {
                            stockId: stock.id,
                            timeframe,
                            timestamp: price.timestamp,
                            ...indicator,
                        },
                    });
                    storedCount++;
                } catch (error) {
                    console.error(`Error storing indicator for ${symbol} at ${price.timestamp}:`, error);
                }
            }

            // Clear cache
            await cache.clearPattern(`indicators:${symbol}:*`);

            return storedCount;
        } catch (error) {
            console.error(`Error storing indicators for ${symbol}:`, error);
            throw error;
        }
    }

    /**
     * Get latest indicators for a stock
     */
    async getLatestIndicators(symbol: string, timeframe: string = '1day'): Promise<IndicatorData | null> {
        const cacheKey = `indicators:latest:${symbol}:${timeframe}`;
        const cached = await cache.get<IndicatorData>(cacheKey);

        if (cached) {
            return cached;
        }

        const stock = await prisma.stock.findUnique({
            where: { symbol },
        });

        if (!stock) {
            return null;
        }

        const latest = await prisma.technicalIndicator.findFirst({
            where: {
                stockId: stock.id,
                timeframe,
            },
            orderBy: { timestamp: 'desc' },
        });

        if (latest) {
            const data: IndicatorData = {
                rsi: latest.rsi || undefined,
                macd: latest.macd || undefined,
                macdSignal: latest.macdSignal || undefined,
                macdHist: latest.macdHist || undefined,
                sma20: latest.sma20 || undefined,
                sma50: latest.sma50 || undefined,
                sma200: latest.sma200 || undefined,
                ema20: latest.ema20 || undefined,
                ema50: latest.ema50 || undefined,
                vwap: latest.vwap || undefined,
                bollingerUpper: latest.bollingerUpper || undefined,
                bollingerMiddle: latest.bollingerMiddle || undefined,
                bollingerLower: latest.bollingerLower || undefined,
                atr: latest.atr || undefined,
                volumeMA: latest.volumeMA || undefined,
                obv: latest.obv || undefined,
                cmf: latest.cmf || undefined,
            };

            // Cache for 15 minutes
            await cache.set(cacheKey, data, 900);

            return data;
        }

        return null;
    }
}

export const indicatorService = new IndicatorService();
export default indicatorService;
