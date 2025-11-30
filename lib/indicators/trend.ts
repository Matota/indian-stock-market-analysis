/**
 * Trend Indicators
 * SMA, EMA, VWAP
 */

import { PricePoint } from './momentum';

/**
 * Calculate SMA (Simple Moving Average)
 * @param prices Array of closing prices
 * @param period SMA period
 */
export function calculateSMA(prices: number[], period: number): number[] {
    if (prices.length < period) {
        return [];
    }

    const sma: number[] = [];

    for (let i = period - 1; i < prices.length; i++) {
        const slice = prices.slice(i - period + 1, i + 1);
        const average = slice.reduce((a, b) => a + b, 0) / period;
        sma.push(average);
    }

    return sma;
}

/**
 * Calculate EMA (Exponential Moving Average)
 * @param prices Array of closing prices
 * @param period EMA period
 */
export function calculateEMA(prices: number[], period: number): number[] {
    if (prices.length < period) {
        return [];
    }

    const ema: number[] = [];
    const multiplier = 2 / (period + 1);

    // Calculate initial SMA as first EMA value
    const initialSMA = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
    ema.push(initialSMA);

    // Calculate EMA for remaining periods
    for (let i = period; i < prices.length; i++) {
        const currentEMA = (prices[i] - ema[ema.length - 1]) * multiplier + ema[ema.length - 1];
        ema.push(currentEMA);
    }

    return ema;
}

/**
 * Calculate VWAP (Volume Weighted Average Price)
 * @param data Array of price data with close, high, low, and volume
 */
export function calculateVWAP(data: PricePoint[]): number[] {
    const vwap: number[] = [];
    let cumulativeTPV = 0; // Typical Price * Volume
    let cumulativeVolume = 0;

    for (const point of data) {
        if (!point.volume || !point.high || !point.low) {
            vwap.push(NaN);
            continue;
        }

        // Typical Price = (High + Low + Close) / 3
        const typicalPrice = (point.high + point.low + point.close) / 3;
        const tpv = typicalPrice * point.volume;

        cumulativeTPV += tpv;
        cumulativeVolume += point.volume;

        vwap.push(cumulativeTPV / cumulativeVolume);
    }

    return vwap;
}

/**
 * Calculate multiple SMAs at once
 * Common periods: 20, 50, 200
 */
export function calculateMultipleSMA(
    prices: number[],
    periods: number[] = [20, 50, 200]
): Record<number, number[]> {
    const result: Record<number, number[]> = {};

    for (const period of periods) {
        result[period] = calculateSMA(prices, period);
    }

    return result;
}

/**
 * Calculate multiple EMAs at once
 * Common periods: 12, 26, 50
 */
export function calculateMultipleEMA(
    prices: number[],
    periods: number[] = [12, 26, 50]
): Record<number, number[]> {
    const result: Record<number, number[]> = {};

    for (const period of periods) {
        result[period] = calculateEMA(prices, period);
    }

    return result;
}

/**
 * Detect moving average crossovers
 * Returns 1 for bullish crossover, -1 for bearish crossover, 0 for no crossover
 */
export function detectMACrossover(
    fastMA: number[],
    slowMA: number[]
): number[] {
    const crossovers: number[] = [];

    for (let i = 1; i < Math.min(fastMA.length, slowMA.length); i++) {
        const prevFast = fastMA[i - 1];
        const prevSlow = slowMA[i - 1];
        const currFast = fastMA[i];
        const currSlow = slowMA[i];

        // Bullish crossover: fast crosses above slow
        if (prevFast <= prevSlow && currFast > currSlow) {
            crossovers.push(1);
        }
        // Bearish crossover: fast crosses below slow
        else if (prevFast >= prevSlow && currFast < currSlow) {
            crossovers.push(-1);
        }
        // No crossover
        else {
            crossovers.push(0);
        }
    }

    return crossovers;
}
