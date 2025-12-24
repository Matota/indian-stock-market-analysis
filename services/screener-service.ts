import prisma from '@/lib/db';
import { cache } from '@/lib/cache/redis';

/**
 * Screener Criteria Interface
 */
export interface ScreenerCriteria {
    // Price
    minPrice?: number;
    maxPrice?: number;
    minMarketCap?: number;
    maxMarketCap?: number;

    // Valuation
    minPE?: number;
    maxPE?: number;
    minPB?: number;
    maxPB?: number;

    // Profitability
    minROE?: number;
    minROCE?: number;
    minOperatingMargin?: number;

    // Growth
    minSalesGrowth?: number;
    minProfitGrowth?: number;

    // Financial Health
    maxDebtToEquity?: number;
    minCurrentRatio?: number;

    // Dividends
    minDividendYield?: number;

    // Health Score
    minHealthScore?: number;

    // Technical
    priceAboveSMA?: number; // e.g., 200 for price > 200 SMA

    // Sector/Industry
    sectors?: string[];
    industries?: string[];

    // Sorting
    sortBy?: 'healthScore' | 'roe' | 'roce' | 'pe' | 'pb' | 'marketCap' | 'dividendYield' | 'profitGrowth';
    sortOrder?: 'asc' | 'desc';

    // Pagination
    limit?: number;
    offset?: number;
}

/**
 * Screener Result Interface
 */
export interface ScreenerResult {
    symbol: string;
    name: string;
    sector: string | null;
    industry: string | null;
    marketCap: number | null;
    currentPrice: number;
    fundamentals: {
        pe?: number;
        pb?: number;
        roe?: number;
        roce?: number;
        debtToEquity?: number;
        currentRatio?: number;
        operatingProfitMargin?: number;
        salesGrowth?: number;
        profitGrowth?: number;
        dividendYield?: number;
    };
    healthScore?: number;
    healthGrade?: string;
}

/**
 * Stock Screener Service
 */
export class ScreenerService {
    /**
     * Screen stocks based on fundamental criteria
     */
    async screenStocks(criteria: ScreenerCriteria): Promise<ScreenerResult[]> {
        const cacheKey = `screener:${JSON.stringify(criteria)}`;
        const cached = await cache.get<ScreenerResult[]>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            // Build where clause
            const where: any = {
                isActive: true,
            };

            if (criteria.sectors && criteria.sectors.length > 0) {
                where.sector = { in: criteria.sectors };
            }

            if (criteria.industries && criteria.industries.length > 0) {
                where.industry = { in: criteria.industries };
            }

            if (criteria.minMarketCap) {
                where.marketCap = { gte: criteria.minMarketCap };
            }

            if (criteria.maxMarketCap) {
                where.marketCap = {
                    ...where.marketCap,
                    lte: criteria.maxMarketCap,
                };
            }

            // Get stocks with fundamentals
            const stocks = await prisma.stock.findMany({
                where,
                include: {
                    fundamentalData: {
                        orderBy: { quarter: 'desc' },
                        take: 1,
                    },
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
                take: 2000,
            });

            const results: ScreenerResult[] = [];
            const { fundamentalService } = await import('./fundamental-service');

            for (const stock of stocks) {
                if (stock.priceData.length === 0 || stock.fundamentalData.length === 0) {
                    continue;
                }

                const price = stock.priceData[0];
                const fundamental = stock.fundamentalData[0];
                const indicator = stock.technicalIndicators.length > 0 ? stock.technicalIndicators[0] : null;

                // Apply price filters
                if (criteria.minPrice && price.close < criteria.minPrice) continue;
                if (criteria.maxPrice && price.close > criteria.maxPrice) continue;

                // Apply valuation filters
                if (criteria.minPE && (fundamental.peRatio === null || fundamental.peRatio < criteria.minPE)) continue;
                if (criteria.maxPE && (fundamental.peRatio === null || fundamental.peRatio > criteria.maxPE)) continue;
                if (criteria.minPB && (fundamental.pbRatio === null || fundamental.pbRatio < criteria.minPB)) continue;
                if (criteria.maxPB && (fundamental.pbRatio === null || fundamental.pbRatio > criteria.maxPB)) continue;

                // Apply profitability filters
                if (criteria.minROE && (fundamental.roe === null || fundamental.roe < criteria.minROE)) continue;
                // Schema doesn't have ROCE, using ROE as proxy or skipping if strict
                if (criteria.minROCE && (fundamental.roe === null || fundamental.roe < criteria.minROCE)) continue;
                if (criteria.minOperatingMargin && (fundamental.operatingMargin === null || fundamental.operatingMargin < criteria.minOperatingMargin)) continue;

                // Apply growth filters
                if (criteria.minSalesGrowth && (fundamental.revenueGrowthYoY === null || fundamental.revenueGrowthYoY < criteria.minSalesGrowth)) continue;
                if (criteria.minProfitGrowth && (fundamental.earningsGrowthYoY === null || fundamental.earningsGrowthYoY < criteria.minProfitGrowth)) continue;

                // Apply financial health filters
                if (criteria.maxDebtToEquity && (fundamental.debtToEquity === null || fundamental.debtToEquity > criteria.maxDebtToEquity)) continue;
                if (criteria.minCurrentRatio && (fundamental.currentRatio === null || fundamental.currentRatio < criteria.minCurrentRatio)) continue;

                // Apply dividend filter
                if (criteria.minDividendYield && (fundamental.dividendYield === null || fundamental.dividendYield < criteria.minDividendYield)) continue;

                // Apply technical filters
                if (criteria.priceAboveSMA && indicator) {
                    const smaKey = `sma${criteria.priceAboveSMA}` as keyof typeof indicator;
                    const smaValue = indicator[smaKey];
                    if (typeof smaValue !== 'number' || price.close <= smaValue) continue;
                }

                // Calculate health score if needed
                let healthScore;
                let healthGrade;
                if (criteria.minHealthScore) {
                    const score = await fundamentalService.calculateHealthScore(stock.symbol);
                    if (!score || score.totalScore < criteria.minHealthScore) continue;
                    healthScore = score.totalScore;
                    healthGrade = score.grade;
                }

                results.push({
                    symbol: stock.symbol,
                    name: stock.name,
                    sector: stock.sector,
                    industry: stock.industry,
                    marketCap: stock.marketCap,
                    currentPrice: price.close,
                    fundamentals: {
                        pe: fundamental.peRatio || undefined, // Map peRatio to pe
                        pb: fundamental.pbRatio || undefined, // Map pbRatio to pb
                        roe: fundamental.roe || undefined,
                        roce: fundamental.roe || undefined, // Fallback to ROE
                        debtToEquity: fundamental.debtToEquity || undefined,
                        currentRatio: fundamental.currentRatio || undefined,
                        operatingProfitMargin: fundamental.operatingMargin || undefined,
                        salesGrowth: fundamental.revenueGrowthYoY || undefined,
                        profitGrowth: fundamental.earningsGrowthYoY || undefined,
                        dividendYield: fundamental.dividendYield || undefined,
                    },
                    healthScore,
                    healthGrade,
                });
            }

            // Apply sorting
            if (criteria.sortBy) {
                results.sort((a, b) => {
                    let aValue: any;
                    let bValue: any;

                    if (criteria.sortBy === 'healthScore') {
                        aValue = a.healthScore || 0;
                        bValue = b.healthScore || 0;
                    } else if (criteria.sortBy === 'marketCap') {
                        aValue = a.marketCap || 0;
                        bValue = b.marketCap || 0;
                    } else {
                        aValue = a.fundamentals[criteria.sortBy as keyof typeof a.fundamentals] || 0;
                        bValue = b.fundamentals[criteria.sortBy as keyof typeof b.fundamentals] || 0;
                    }

                    if (criteria.sortOrder === 'asc') {
                        return aValue - bValue;
                    } else {
                        return bValue - aValue;
                    }
                });
            }

            // Apply pagination
            const offset = criteria.offset || 0;
            const limit = criteria.limit || 50;
            const paginatedResults = results.slice(offset, offset + limit);

            // Cache for 10 minutes
            await cache.set(cacheKey, paginatedResults, 600);

            return paginatedResults;
        } catch (error) {
            console.error('Screener error:', error);
            throw error;
        }
    }

    /**
     * Predefined screener: Quality Stocks
     */
    async qualityStocks(): Promise<ScreenerResult[]> {
        return this.screenStocks({
            minROE: 15,
            minROCE: 15,
            maxDebtToEquity: 1,
            minCurrentRatio: 1.5,
            minHealthScore: 60,
            sortBy: 'healthScore',
            sortOrder: 'desc',
            limit: 20,
        });
    }

    /**
     * Predefined screener: Growth Stocks
     */
    async growthStocks(): Promise<ScreenerResult[]> {
        return this.screenStocks({
            minSalesGrowth: 15,
            minProfitGrowth: 15,
            minROE: 12,
            sortBy: 'profitGrowth',
            sortOrder: 'desc',
            limit: 20,
        });
    }

    /**
     * Predefined screener: Value Stocks
     */
    async valueStocks(): Promise<ScreenerResult[]> {
        return this.screenStocks({
            maxPE: 15,
            maxPB: 3,
            minROE: 10,
            maxDebtToEquity: 1.5,
            sortBy: 'pe',
            sortOrder: 'asc',
            limit: 20,
        });
    }

    /**
     * Predefined screener: Dividend Stocks
     */
    async dividendStocks(): Promise<ScreenerResult[]> {
        return this.screenStocks({
            minDividendYield: 2,
            maxDebtToEquity: 1,
            minCurrentRatio: 1.5,
            sortBy: 'dividendYield',
            sortOrder: 'desc',
            limit: 20,
        });
    }
}

export const screenerService = new ScreenerService();
export default screenerService;
