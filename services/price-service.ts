import prisma from '@/lib/db';
import { nseClient } from '@/lib/api/nse-client';
import { cache } from '@/lib/cache/redis';
import { subYears, format, parseISO, startOfDay, endOfDay } from 'date-fns';

/**
 * Price Service - Manages OHLCV price data
 */
export class PriceService {
    /**
     * Fetch and store historical data for a stock
     * @param symbol Stock symbol
     * @param years Number of years of historical data (default: 2)
     */
    async fetchHistoricalData(symbol: string, years: number = 2): Promise<number> {
        try {
            const stock = await prisma.stock.findUnique({
                where: { symbol },
            });

            if (!stock) {
                throw new Error(`Stock ${symbol} not found in database`);
            }

            const toDate = new Date();
            const fromDate = subYears(toDate, years);

            const fromStr = format(fromDate, 'dd-MM-yyyy');
            const toStr = format(toDate, 'dd-MM-yyyy');

            console.log(`Fetching historical data for ${symbol} from ${fromStr} to ${toStr}`);

            const historicalData = await nseClient.getHistoricalData(symbol, fromStr, toStr);

            if (!historicalData || historicalData.length === 0) {
                console.log(`No historical data found for ${symbol}`);
                return 0;
            }

            console.log(`Fetched ${historicalData.length} data points for ${symbol}`);

            // Store daily data
            let storedCount = 0;
            for (const data of historicalData) {
                try {
                    const timestamp = parseISO(data.CH_TIMESTAMP || data.mTIMESTAMP);

                    await prisma.priceData.upsert({
                        where: {
                            stockId_timestamp_timeframe: {
                                stockId: stock.id,
                                timestamp,
                                timeframe: '1day',
                            },
                        },
                        update: {
                            open: parseFloat(data.CH_OPENING_PRICE || data.OPEN_PRICE),
                            high: parseFloat(data.CH_TRADE_HIGH_PRICE || data.HIGH_PRICE),
                            low: parseFloat(data.CH_TRADE_LOW_PRICE || data.LOW_PRICE),
                            close: parseFloat(data.CH_CLOSING_PRICE || data.CLOSE_PRICE),
                            volume: BigInt(data.CH_TOT_TRADED_QTY || data.TTL_TRD_QNTY || 0),
                        },
                        create: {
                            stockId: stock.id,
                            timestamp,
                            timeframe: '1day',
                            open: parseFloat(data.CH_OPENING_PRICE || data.OPEN_PRICE),
                            high: parseFloat(data.CH_TRADE_HIGH_PRICE || data.HIGH_PRICE),
                            low: parseFloat(data.CH_TRADE_LOW_PRICE || data.LOW_PRICE),
                            close: parseFloat(data.CH_CLOSING_PRICE || data.CLOSE_PRICE),
                            volume: BigInt(data.CH_TOT_TRADED_QTY || data.TTL_TRD_QNTY || 0),
                        },
                    });
                    storedCount++;
                } catch (error) {
                    console.error(`Error storing price data for ${symbol}:`, error);
                }
            }

            console.log(`Stored ${storedCount} data points for ${symbol}`);

            // Clear cache for this stock
            await cache.clearPattern(`price:${symbol}:*`);

            return storedCount;
        } catch (error) {
            console.error(`Error fetching historical data for ${symbol}:`, error);
            throw error;
        }
    }

    /**
     * Get price data for a stock
     */
    async getPriceData(
        symbol: string,
        timeframe: string = '1day',
        options?: {
            from?: Date;
            to?: Date;
            limit?: number;
        }
    ) {
        const stock = await prisma.stock.findUnique({
            where: { symbol },
        });

        if (!stock) {
            throw new Error(`Stock ${symbol} not found`);
        }

        const cacheKey = `price:${symbol}:${timeframe}:${JSON.stringify(options || {})}`;
        const cached = await cache.get<any[]>(cacheKey);

        if (cached) {
            return cached;
        }

        const priceData = await prisma.priceData.findMany({
            where: {
                stockId: stock.id,
                timeframe,
                ...(options?.from && { timestamp: { gte: options.from } }),
                ...(options?.to && { timestamp: { lte: options.to } }),
            },
            orderBy: { timestamp: 'desc' },
            take: options?.limit,
        });

        // Convert BigInt to string for JSON serialization
        const serializedData = priceData.map(d => ({
            ...d,
            volume: d.volume.toString(),
        }));

        // Cache for 15 minutes
        await cache.set(cacheKey, serializedData, 900);

        return serializedData;
    }

    /**
     * Get latest price for a stock
     */
    async getLatestPrice(symbol: string, timeframe: string = '1day') {
        const stock = await prisma.stock.findUnique({
            where: { symbol },
        });

        if (!stock) {
            throw new Error(`Stock ${symbol} not found`);
        }

        const cacheKey = `price:latest:${symbol}:${timeframe}`;
        const cached = await cache.get<any>(cacheKey);

        if (cached) {
            return cached;
        }

        const latestPrice = await prisma.priceData.findFirst({
            where: {
                stockId: stock.id,
                timeframe,
            },
            orderBy: { timestamp: 'desc' },
        });

        if (latestPrice) {
            const serialized = {
                ...latestPrice,
                volume: latestPrice.volume.toString(),
            };

            // Cache for 15 minutes
            await cache.set(cacheKey, serialized, 900);

            return serialized;
        }

        return null;
    }

    /**
     * Update current price from NSE API
     */
    async updateCurrentPrice(symbol: string): Promise<boolean> {
        try {
            const stock = await prisma.stock.findUnique({
                where: { symbol },
            });

            if (!stock) {
                throw new Error(`Stock ${symbol} not found`);
            }

            const quote = await nseClient.getQuote(symbol);

            if (!quote || !quote.priceInfo) {
                return false;
            }

            const priceInfo = quote.priceInfo;
            const timestamp = new Date();

            // Store as 1-minute data
            await prisma.priceData.create({
                data: {
                    stockId: stock.id,
                    timestamp,
                    timeframe: '1min',
                    open: parseFloat(priceInfo.open || priceInfo.lastPrice),
                    high: parseFloat(priceInfo.intraDayHighLow?.max || priceInfo.lastPrice),
                    low: parseFloat(priceInfo.intraDayHighLow?.min || priceInfo.lastPrice),
                    close: parseFloat(priceInfo.lastPrice),
                    volume: BigInt(quote.preOpenMarket?.totalTradedVolume || 0),
                },
            });

            // Clear cache
            await cache.clearPattern(`price:${symbol}:*`);
            await cache.clearPattern(`price:latest:${symbol}:*`);

            return true;
        } catch (error) {
            console.error(`Error updating current price for ${symbol}:`, error);
            return false;
        }
    }

    /**
     * Batch update prices for multiple stocks
     */
    async batchUpdatePrices(symbols: string[]): Promise<number> {
        let successCount = 0;

        for (const symbol of symbols) {
            try {
                const success = await this.updateCurrentPrice(symbol);
                if (success) {
                    successCount++;
                }

                // Add small delay to avoid rate limiting
                await new Promise(resolve => setTimeout(resolve, 100));
            } catch (error) {
                console.error(`Error updating price for ${symbol}:`, error);
            }
        }

        return successCount;
    }

    /**
     * Get price change percentage
     */
    async getPriceChange(symbol: string, days: number = 1) {
        const stock = await prisma.stock.findUnique({
            where: { symbol },
        });

        if (!stock) {
            return null;
        }

        const prices = await prisma.priceData.findMany({
            where: {
                stockId: stock.id,
                timeframe: '1day',
            },
            orderBy: { timestamp: 'desc' },
            take: days + 1,
        });

        if (prices.length < 2) {
            return null;
        }

        const currentPrice = prices[0].close;
        const previousPrice = prices[days]?.close || prices[prices.length - 1].close;

        const change = currentPrice - previousPrice;
        const changePercent = (change / previousPrice) * 100;

        return {
            current: currentPrice,
            previous: previousPrice,
            change,
            changePercent,
        };
    }
}

export const priceService = new PriceService();
export default priceService;
