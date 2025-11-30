import prisma from '@/lib/db';
import { nseClient } from '@/lib/api/nse-client';
import { cache } from '@/lib/cache/redis';

/**
 * Stock Service - Manages stock master data
 */
export class StockService {
    /**
     * Sync all NSE stocks to database
     */
    async syncAllStocks(): Promise<number> {
        try {
            console.log('Fetching all NSE stocks...');
            const stocks = await nseClient.getAllStocks();

            if (!stocks || stocks.length === 0) {
                console.log('No stocks fetched from NSE');
                return 0;
            }

            console.log(`Fetched ${stocks.length} stocks from NSE`);
            let syncedCount = 0;

            // Process in batches to avoid overwhelming the database
            const batchSize = 50;
            for (let i = 0; i < stocks.length; i += batchSize) {
                const batch = stocks.slice(i, i + batchSize);

                await Promise.all(
                    batch.map(async (stock: any) => {
                        try {
                            await prisma.stock.upsert({
                                where: { symbol: stock.symbol },
                                update: {
                                    name: stock.meta?.companyName || stock.symbol,
                                    sector: stock.meta?.sector || null,
                                    industry: stock.meta?.industry || null,
                                    isActive: true,
                                    updatedAt: new Date(),
                                },
                                create: {
                                    symbol: stock.symbol,
                                    name: stock.meta?.companyName || stock.symbol,
                                    sector: stock.meta?.sector || null,
                                    industry: stock.meta?.industry || null,
                                    isin: stock.meta?.isin || null,
                                    isActive: true,
                                },
                            });
                            syncedCount++;
                        } catch (error) {
                            console.error(`Error syncing stock ${stock.symbol}:`, error);
                        }
                    })
                );

                console.log(`Synced ${Math.min(i + batchSize, stocks.length)}/${stocks.length} stocks`);
            }

            // Clear stock list cache
            await cache.del('stocks:all');

            console.log(`Successfully synced ${syncedCount} stocks`);
            return syncedCount;
        } catch (error) {
            console.error('Error syncing stocks:', error);
            throw error;
        }
    }

    /**
     * Get all active stocks from database
     */
    async getAllStocks(options?: {
        sector?: string;
        limit?: number;
        offset?: number;
    }) {
        const cacheKey = `stocks:all:${JSON.stringify(options || {})}`;
        const cached = await cache.get<any[]>(cacheKey);

        if (cached) {
            return cached;
        }

        const stocks = await prisma.stock.findMany({
            where: {
                isActive: true,
                ...(options?.sector && { sector: options.sector }),
            },
            take: options?.limit,
            skip: options?.offset,
            orderBy: { symbol: 'asc' },
        });

        // Cache for 1 hour
        await cache.set(cacheKey, stocks, 3600);

        return stocks;
    }

    /**
     * Get stock by symbol
     */
    async getStockBySymbol(symbol: string) {
        const cacheKey = `stock:${symbol}`;
        const cached = await cache.get<any>(cacheKey);

        if (cached) {
            return cached;
        }

        const stock = await prisma.stock.findUnique({
            where: { symbol },
        });

        if (stock) {
            // Cache for 1 hour
            await cache.set(cacheKey, stock, 3600);
        }

        return stock;
    }

    /**
     * Get stocks by sector
     */
    async getStocksBySector(sector: string) {
        return this.getAllStocks({ sector });
    }

    /**
     * Search stocks by name or symbol
     */
    async searchStocks(query: string, limit: number = 10) {
        const stocks = await prisma.stock.findMany({
            where: {
                isActive: true,
                OR: [
                    { symbol: { contains: query, mode: 'insensitive' } },
                    { name: { contains: query, mode: 'insensitive' } },
                ],
            },
            take: limit,
            orderBy: { symbol: 'asc' },
        });

        return stocks;
    }

    /**
     * Get total stock count
     */
    async getStockCount(sector?: string) {
        return prisma.stock.count({
            where: {
                isActive: true,
                ...(sector && { sector }),
            },
        });
    }

    /**
     * Get all unique sectors
     */
    async getAllSectors() {
        const cacheKey = 'stocks:sectors';
        const cached = await cache.get<string[]>(cacheKey);

        if (cached) {
            return cached;
        }

        const sectors = await prisma.stock.findMany({
            where: {
                isActive: true,
                sector: { not: null },
            },
            select: { sector: true },
            distinct: ['sector'],
        });

        const sectorList = sectors
            .map(s => s.sector)
            .filter(Boolean) as string[];

        // Cache for 1 day
        await cache.set(cacheKey, sectorList, 86400);

        return sectorList;
    }
}

export const stockService = new StockService();
export default stockService;
