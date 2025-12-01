import prisma from '@/lib/db';
import { cache } from '@/lib/cache/redis';

/**
 * Fundamental Health Score Components
 */
interface HealthScoreComponents {
    profitability: number; // 0-30
    growth: number; // 0-25
    valuation: number; // 0-20
    financial: number; // 0-15
    quality: number; // 0-10
}

/**
 * Fundamental Analysis Service
 */
export class FundamentalService {
    /**
     * Calculate fundamental health score (0-100)
     * Based on profitability, growth, valuation, financial stability, and quality
     */
    async calculateHealthScore(symbol: string): Promise<{
        totalScore: number;
        components: HealthScoreComponents;
        grade: string;
    } | null> {
        const cacheKey = `health-score:${symbol}`;
        const cached = await cache.get<any>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            const stock = await prisma.stock.findUnique({
                where: { symbol },
                include: {
                    fundamentalData: {
                        orderBy: { quarter: 'desc' },
                        take: 1,
                    },
                },
            });

            if (!stock || !stock.fundamentalData || stock.fundamentalData.length === 0) {
                return null;
            }

            const data = stock.fundamentalData[0];

            const components: HealthScoreComponents = {
                profitability: this.scoreProfitability(data),
                growth: this.scoreGrowth(data),
                valuation: this.scoreValuation(data),
                financial: this.scoreFinancialHealth(data),
                quality: this.scoreQuality(data),
            };

            const totalScore = Object.values(components).reduce((sum, score) => sum + score, 0);
            const grade = this.getGrade(totalScore);

            const result = { totalScore, components, grade };

            // Cache for 1 day
            await cache.set(cacheKey, result, 86400);

            return result;
        } catch (error) {
            console.error(`Error calculating health score for ${symbol}:`, error);
            return null;
        }
    }

    /**
     * Score profitability (0-30)
     */
    private scoreProfitability(data: any): number {
        let score = 0;

        // ROE (Return on Equity) - up to 12 points
        if (data.roe !== null) {
            if (data.roe >= 20) score += 12;
            else if (data.roe >= 15) score += 9;
            else if (data.roe >= 10) score += 6;
            else if (data.roe >= 5) score += 3;
        }

        // ROCE (Return on Capital Employed) - up to 10 points
        if (data.roce !== null) {
            if (data.roce >= 20) score += 10;
            else if (data.roce >= 15) score += 7;
            else if (data.roce >= 10) score += 5;
            else if (data.roce >= 5) score += 2;
        }

        // Operating Profit Margin - up to 8 points
        if (data.operatingProfitMargin !== null) {
            if (data.operatingProfitMargin >= 20) score += 8;
            else if (data.operatingProfitMargin >= 15) score += 6;
            else if (data.operatingProfitMargin >= 10) score += 4;
            else if (data.operatingProfitMargin >= 5) score += 2;
        }

        return Math.min(30, score);
    }

    /**
     * Score growth (0-25)
     */
    private scoreGrowth(data: any): number {
        let score = 0;

        // Sales Growth - up to 10 points
        if (data.salesGrowth !== null) {
            if (data.salesGrowth >= 25) score += 10;
            else if (data.salesGrowth >= 15) score += 7;
            else if (data.salesGrowth >= 10) score += 5;
            else if (data.salesGrowth >= 5) score += 3;
            else if (data.salesGrowth > 0) score += 1;
        }

        // Profit Growth - up to 10 points
        if (data.profitGrowth !== null) {
            if (data.profitGrowth >= 25) score += 10;
            else if (data.profitGrowth >= 15) score += 7;
            else if (data.profitGrowth >= 10) score += 5;
            else if (data.profitGrowth >= 5) score += 3;
            else if (data.profitGrowth > 0) score += 1;
        }

        // EPS Growth - up to 5 points
        if (data.eps !== null && data.eps > 0) {
            score += 5;
        }

        return Math.min(25, score);
    }

    /**
     * Score valuation (0-20)
     */
    private scoreValuation(data: any): number {
        let score = 0;

        // P/E Ratio - up to 10 points (lower is better, but not too low)
        if (data.pe !== null) {
            if (data.pe > 0 && data.pe <= 15) score += 10;
            else if (data.pe <= 20) score += 7;
            else if (data.pe <= 25) score += 5;
            else if (data.pe <= 35) score += 3;
        }

        // P/B Ratio - up to 10 points (lower is better)
        if (data.pb !== null) {
            if (data.pb > 0 && data.pb <= 2) score += 10;
            else if (data.pb <= 3) score += 7;
            else if (data.pb <= 5) score += 5;
            else if (data.pb <= 7) score += 3;
        }

        return Math.min(20, score);
    }

    /**
     * Score financial health (0-15)
     */
    private scoreFinancialHealth(data: any): number {
        let score = 0;

        // Debt to Equity - up to 10 points (lower is better)
        if (data.debtToEquity !== null) {
            if (data.debtToEquity <= 0.5) score += 10;
            else if (data.debtToEquity <= 1) score += 7;
            else if (data.debtToEquity <= 1.5) score += 5;
            else if (data.debtToEquity <= 2) score += 3;
        }

        // Current Ratio - up to 5 points
        if (data.currentRatio !== null) {
            if (data.currentRatio >= 2) score += 5;
            else if (data.currentRatio >= 1.5) score += 4;
            else if (data.currentRatio >= 1) score += 2;
        }

        return Math.min(15, score);
    }

    /**
     * Score quality (0-10)
     */
    private scoreQuality(data: any): number {
        let score = 0;

        // Interest Coverage - up to 5 points
        if (data.interestCoverage !== null) {
            if (data.interestCoverage >= 5) score += 5;
            else if (data.interestCoverage >= 3) score += 3;
            else if (data.interestCoverage >= 2) score += 2;
        }

        // Dividend Yield - up to 5 points
        if (data.dividendYield !== null) {
            if (data.dividendYield >= 3) score += 5;
            else if (data.dividendYield >= 2) score += 3;
            else if (data.dividendYield >= 1) score += 2;
        }

        return Math.min(10, score);
    }

    /**
     * Get letter grade from score
     */
    private getGrade(score: number): string {
        if (score >= 80) return 'A+';
        if (score >= 70) return 'A';
        if (score >= 60) return 'B+';
        if (score >= 50) return 'B';
        if (score >= 40) return 'C';
        if (score >= 30) return 'D';
        return 'F';
    }

    /**
     * Get peer comparison for a stock
     */
    async getPeerComparison(symbol: string): Promise<{
        stock: any;
        peers: any[];
        sectorAverage: any;
    } | null> {
        const cacheKey = `peer-comparison:${symbol}`;
        const cached = await cache.get<any>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            const stock = await prisma.stock.findUnique({
                where: { symbol },
                include: {
                    fundamentalData: {
                        orderBy: { quarter: 'desc' },
                        take: 1,
                    },
                },
            });

            if (!stock || !stock.sector) {
                return null;
            }

            // Get peers in the same sector
            const peers = await prisma.stock.findMany({
                where: {
                    sector: stock.sector,
                    symbol: { not: symbol },
                    isActive: true,
                },
                include: {
                    fundamentalData: {
                        orderBy: { quarter: 'desc' },
                        take: 1,
                    },
                },
                take: 10, // Top 10 peers
            });

            // Calculate sector averages
            const allStocksInSector = [stock, ...peers].filter(s =>
                s.fundamentalData && s.fundamentalData.length > 0
            );

            const sectorAverage = this.calculateSectorAverages(allStocksInSector);

            const result = {
                stock: {
                    symbol: stock.symbol,
                    name: stock.name,
                    sector: stock.sector,
                    fundamentals: stock.fundamentalData[0],
                },
                peers: peers
                    .filter(p => p.fundamentalData && p.fundamentalData.length > 0)
                    .map(p => ({
                        symbol: p.symbol,
                        name: p.name,
                        fundamentals: p.fundamentalData[0],
                    })),
                sectorAverage,
            };

            // Cache for 1 day
            await cache.set(cacheKey, result, 86400);

            return result;
        } catch (error) {
            console.error(`Error getting peer comparison for ${symbol}:`, error);
            return null;
        }
    }

    /**
     * Calculate sector averages
     */
    private calculateSectorAverages(stocks: any[]): any {
        const validStocks = stocks.filter(s => s.fundamentalData && s.fundamentalData.length > 0);

        if (validStocks.length === 0) {
            return null;
        }

        const metrics = [
            'pe', 'pb', 'roe', 'roce', 'debtToEquity', 'currentRatio',
            'operatingProfitMargin', 'salesGrowth', 'profitGrowth', 'dividendYield'
        ];

        const averages: any = {};

        for (const metric of metrics) {
            const values = validStocks
                .map(s => s.fundamentalData[0][metric])
                .filter((v: any) => v !== null && !isNaN(v));

            if (values.length > 0) {
                averages[metric] = values.reduce((sum: number, v: number) => sum + v, 0) / values.length;
            } else {
                averages[metric] = null;
            }
        }

        return averages;
    }

    /**
     * Get top stocks by health score
     */
    async getTopHealthScores(limit: number = 20): Promise<any[]> {
        const cacheKey = `top-health-scores:${limit}`;
        const cached = await cache.get<any[]>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            const stocks = await prisma.stock.findMany({
                where: { isActive: true },
                select: { symbol: true, name: true, sector: true },
                take: 500, // Limit to avoid overwhelming
            });

            const scoredStocks: any[] = [];

            for (const stock of stocks) {
                const healthScore = await this.calculateHealthScore(stock.symbol);

                if (healthScore) {
                    scoredStocks.push({
                        symbol: stock.symbol,
                        name: stock.name,
                        sector: stock.sector,
                        score: healthScore.totalScore,
                        grade: healthScore.grade,
                        components: healthScore.components,
                    });
                }
            }

            // Sort by score descending
            scoredStocks.sort((a, b) => b.score - a.score);

            const topStocks = scoredStocks.slice(0, limit);

            // Cache for 6 hours
            await cache.set(cacheKey, topStocks, 21600);

            return topStocks;
        } catch (error) {
            console.error('Error getting top health scores:', error);
            return [];
        }
    }
}

export const fundamentalService = new FundamentalService();
export default fundamentalService;
