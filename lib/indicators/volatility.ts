/**
 * Volatility Indicators
 * Bollinger Bands, ATR (Average True Range)
 */

import { PricePoint } from './momentum';
import { calculateSMA } from './trend';

/**
 * Calculate Bollinger Bands
 * @param prices Array of closing prices
 * @param period Period for SMA (default: 20)
 * @param stdDev Number of standard deviations (default: 2)
 */
export function calculateBollingerBands(
    prices: number[],
    period: number = 20,
    stdDev: number = 2
): { upper: number[]; middle: number[]; lower: number[] } {
    const middle = calculateSMA(prices, period);
    const upper: number[] = [];
    const lower: number[] = [];

    for (let i = period - 1; i < prices.length; i++) {
        const slice = prices.slice(i - period + 1, i + 1);
        const sma = middle[i - period + 1];

        // Calculate standard deviation
        const variance = slice.reduce((sum, price) => sum + Math.pow(price - sma, 2), 0) / period;
        const sd = Math.sqrt(variance);

        upper.push(sma + (stdDev * sd));
        lower.push(sma - (stdDev * sd));
    }

    return { upper, middle, lower };
}

/**
 * Calculate ATR (Average True Range)
 * @param data Array of price data with high, low, close
 * @param period ATR period (default: 14)
 */
export function calculateATR(data: PricePoint[], period: number = 14): number[] {
    if (data.length < period + 1) {
        return [];
    }

    const trueRanges: number[] = [];

    // Calculate True Range for each period
    for (let i = 1; i < data.length; i++) {
        const high = data[i].high || data[i].close;
        const low = data[i].low || data[i].close;
        const prevClose = data[i - 1].close;

        const tr = Math.max(
            high - low,
            Math.abs(high - prevClose),
            Math.abs(low - prevClose)
        );

        trueRanges.push(tr);
    }

    // Calculate ATR (smoothed average of True Range)
    const atr: number[] = [];

    // First ATR is simple average
    let currentATR = trueRanges.slice(0, period).reduce((a, b) => a + b, 0) / period;
    atr.push(currentATR);

    // Subsequent ATRs are smoothed
    for (let i = period; i < trueRanges.length; i++) {
        currentATR = ((currentATR * (period - 1)) + trueRanges[i]) / period;
        atr.push(currentATR);
    }

    return atr;
}

/**
 * Calculate Bollinger Band Width
 * Measures the width of the bands (volatility indicator)
 */
export function calculateBBWidth(
    prices: number[],
    period: number = 20,
    stdDev: number = 2
): number[] {
    const { upper, lower, middle } = calculateBollingerBands(prices, period, stdDev);
    const width: number[] = [];

    for (let i = 0; i < upper.length; i++) {
        width.push((upper[i] - lower[i]) / middle[i]);
    }

    return width;
}

/**
 * Calculate Bollinger Band %B
 * Shows where price is relative to the bands
 * %B = (Price - Lower Band) / (Upper Band - Lower Band)
 */
export function calculateBBPercent(
    prices: number[],
    period: number = 20,
    stdDev: number = 2
): number[] {
    const { upper, lower } = calculateBollingerBands(prices, period, stdDev);
    const percentB: number[] = [];

    for (let i = 0; i < upper.length; i++) {
        const price = prices[i + period - 1];
        const pctB = (price - lower[i]) / (upper[i] - lower[i]);
        percentB.push(pctB);
    }

    return percentB;
}
