/**
 * Volume Indicators
 * Volume MA, OBV (On-Balance Volume), CMF (Chaikin Money Flow)
 */

import { PricePoint } from './momentum';
import { calculateSMA } from './trend';

/**
 * Calculate Volume Moving Average
 * @param volumes Array of volume values
 * @param period Period for moving average (default: 20)
 */
export function calculateVolumeMA(volumes: number[], period: number = 20): number[] {
    return calculateSMA(volumes, period);
}

/**
 * Calculate OBV (On-Balance Volume)
 * @param data Array of price data with close and volume
 */
export function calculateOBV(data: PricePoint[]): number[] {
    if (data.length < 2) {
        return [];
    }

    const obv: number[] = [];
    let currentOBV = data[0].volume || 0;
    obv.push(currentOBV);

    for (let i = 1; i < data.length; i++) {
        const volume = data[i].volume || 0;

        if (data[i].close > data[i - 1].close) {
            // Price up: add volume
            currentOBV += volume;
        } else if (data[i].close < data[i - 1].close) {
            // Price down: subtract volume
            currentOBV -= volume;
        }
        // Price unchanged: OBV unchanged

        obv.push(currentOBV);
    }

    return obv;
}

/**
 * Calculate CMF (Chaikin Money Flow)
 * @param data Array of price data with high, low, close, and volume
 * @param period CMF period (default: 20)
 */
export function calculateCMF(data: PricePoint[], period: number = 20): number[] {
    if (data.length < period) {
        return [];
    }

    const cmf: number[] = [];

    for (let i = period - 1; i < data.length; i++) {
        const slice = data.slice(i - period + 1, i + 1);

        let sumMoneyFlowVolume = 0;
        let sumVolume = 0;

        for (const point of slice) {
            if (!point.high || !point.low || !point.volume) {
                continue;
            }

            // Money Flow Multiplier = [(Close - Low) - (High - Close)] / (High - Low)
            const mfMultiplier = ((point.close - point.low) - (point.high - point.close)) /
                (point.high - point.low);

            // Money Flow Volume = Money Flow Multiplier * Volume
            const mfVolume = mfMultiplier * point.volume;

            sumMoneyFlowVolume += mfVolume;
            sumVolume += point.volume;
        }

        // CMF = Sum of Money Flow Volume / Sum of Volume
        const cmfValue = sumVolume !== 0 ? sumMoneyFlowVolume / sumVolume : 0;
        cmf.push(cmfValue);
    }

    return cmf;
}

/**
 * Calculate Volume Rate of Change
 * @param volumes Array of volume values
 * @param period Period for ROC (default: 12)
 */
export function calculateVolumeROC(volumes: number[], period: number = 12): number[] {
    if (volumes.length < period + 1) {
        return [];
    }

    const roc: number[] = [];

    for (let i = period; i < volumes.length; i++) {
        const currentVolume = volumes[i];
        const pastVolume = volumes[i - period];

        if (pastVolume !== 0) {
            const rocValue = ((currentVolume - pastVolume) / pastVolume) * 100;
            roc.push(rocValue);
        } else {
            roc.push(0);
        }
    }

    return roc;
}

/**
 * Detect volume spikes
 * Returns true if volume is significantly higher than average
 * @param volumes Array of volume values
 * @param period Period for average calculation
 * @param threshold Multiplier for spike detection (default: 2.0)
 */
export function detectVolumeSpikes(
    volumes: number[],
    period: number = 20,
    threshold: number = 2.0
): boolean[] {
    const volumeMA = calculateVolumeMA(volumes, period);
    const spikes: boolean[] = [];

    for (let i = 0; i < volumes.length; i++) {
        if (i < period - 1) {
            spikes.push(false);
        } else {
            const avgVolume = volumeMA[i - period + 1];
            const isSpike = volumes[i] > (avgVolume * threshold);
            spikes.push(isSpike);
        }
    }

    return spikes;
}
