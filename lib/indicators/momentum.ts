/**
 * Momentum Indicators
 * RSI, MACD, Stochastic, Rate of Change
 */

export interface PricePoint {
    close: number;
    high?: number;
    low?: number;
    volume?: number;
    timestamp?: Date;
}

/**
 * Calculate RSI (Relative Strength Index)
 * @param prices Array of closing prices
 * @param period RSI period (default: 14)
 */
export function calculateRSI(prices: number[], period: number = 14): number[] {
    if (prices.length < period + 1) {
        return [];
    }

    const rsi: number[] = [];
    const gains: number[] = [];
    const losses: number[] = [];

    // Calculate initial gains and losses
    for (let i = 1; i < prices.length; i++) {
        const change = prices[i] - prices[i - 1];
        gains.push(change > 0 ? change : 0);
        losses.push(change < 0 ? Math.abs(change) : 0);
    }

    // Calculate initial average gain and loss
    let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
    let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;

    // Calculate RSI for first period
    const rs = avgGain / avgLoss;
    rsi.push(100 - (100 / (1 + rs)));

    // Calculate RSI for remaining periods using smoothed averages
    for (let i = period; i < gains.length; i++) {
        avgGain = (avgGain * (period - 1) + gains[i]) / period;
        avgLoss = (avgLoss * (period - 1) + losses[i]) / period;

        const rs = avgGain / avgLoss;
        rsi.push(100 - (100 / (1 + rs)));
    }

    return rsi;
}

/**
 * Calculate MACD (Moving Average Convergence Divergence)
 * @param prices Array of closing prices
 * @param fastPeriod Fast EMA period (default: 12)
 * @param slowPeriod Slow EMA period (default: 26)
 * @param signalPeriod Signal line period (default: 9)
 */
export function calculateMACD(
    prices: number[],
    fastPeriod: number = 12,
    slowPeriod: number = 26,
    signalPeriod: number = 9
): { macd: number[]; signal: number[]; histogram: number[] } {
    const fastEMA = calculateEMA(prices, fastPeriod);
    const slowEMA = calculateEMA(prices, slowPeriod);

    // Calculate MACD line
    const macdLine: number[] = [];
    const startIndex = slowPeriod - 1;

    for (let i = 0; i < fastEMA.length && i < slowEMA.length; i++) {
        macdLine.push(fastEMA[i] - slowEMA[i]);
    }

    // Calculate signal line (EMA of MACD)
    const signalLine = calculateEMA(macdLine, signalPeriod);

    // Calculate histogram
    const histogram: number[] = [];
    for (let i = 0; i < macdLine.length && i < signalLine.length; i++) {
        histogram.push(macdLine[i] - signalLine[i]);
    }

    return {
        macd: macdLine,
        signal: signalLine,
        histogram,
    };
}

/**
 * Calculate EMA (Exponential Moving Average)
 * Helper function for MACD and other indicators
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
 * Calculate Stochastic Oscillator
 * @param data Array of price data with high, low, close
 * @param period K period (default: 14)
 * @param smoothK K smoothing (default: 3)
 * @param smoothD D smoothing (default: 3)
 */
export function calculateStochastic(
    data: PricePoint[],
    period: number = 14,
    smoothK: number = 3,
    smoothD: number = 3
): { k: number[]; d: number[] } {
    if (data.length < period) {
        return { k: [], d: [] };
    }

    const rawK: number[] = [];

    // Calculate %K
    for (let i = period - 1; i < data.length; i++) {
        const slice = data.slice(i - period + 1, i + 1);
        const highest = Math.max(...slice.map(p => p.high || p.close));
        const lowest = Math.min(...slice.map(p => p.low || p.close));
        const current = data[i].close;

        const k = ((current - lowest) / (highest - lowest)) * 100;
        rawK.push(k);
    }

    // Smooth %K
    const k = calculateSMA(rawK, smoothK);

    // Calculate %D (SMA of %K)
    const d = calculateSMA(k, smoothD);

    return { k, d };
}

/**
 * Calculate Rate of Change (ROC)
 * @param prices Array of closing prices
 * @param period ROC period (default: 12)
 */
export function calculateROC(prices: number[], period: number = 12): number[] {
    if (prices.length < period + 1) {
        return [];
    }

    const roc: number[] = [];

    for (let i = period; i < prices.length; i++) {
        const currentPrice = prices[i];
        const pastPrice = prices[i - period];
        const rocValue = ((currentPrice - pastPrice) / pastPrice) * 100;
        roc.push(rocValue);
    }

    return roc;
}

/**
 * Calculate SMA (Simple Moving Average)
 * Helper function used by other indicators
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
