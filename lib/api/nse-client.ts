import axios, { AxiosInstance } from 'axios';
import { cache } from '../cache/redis';

/**
 * NSE API Client for fetching stock market data
 * Uses 15-minute delayed data from NSE official website
 */
class NSEClient {
    private client: AxiosInstance;
    private baseURL: string;
    private headers: Record<string, string>;

    constructor() {
        this.baseURL = process.env.NSE_API_BASE_URL || 'https://www.nseindia.com';

        // NSE requires specific headers to prevent blocking
        this.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate, br',
            'Connection': 'keep-alive',
        };

        this.client = axios.create({
            baseURL: this.baseURL,
            headers: this.headers,
            timeout: 30000,
        });

        // Add request interceptor for cookie handling
        this.client.interceptors.request.use(async (config) => {
            // Get cookies by visiting homepage first (NSE requirement)
            const cookies = await this.getCookies();
            if (cookies) {
                config.headers['Cookie'] = cookies;
            }
            return config;
        });
    }

    /**
     * Get cookies by visiting NSE homepage
     */
    private async getCookies(): Promise<string | null> {
        const cacheKey = 'nse:cookies';
        const cached = await cache.get<string>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            const response = await axios.get(this.baseURL, {
                headers: this.headers,
            });

            const cookies = response.headers['set-cookie']?.join('; ') || null;

            if (cookies) {
                // Cache cookies for 5 minutes
                await cache.set(cacheKey, cookies, 300);
            }

            return cookies;
        } catch (error) {
            console.error('Error getting NSE cookies:', error);
            return null;
        }
    }

    /**
     * Get all NSE equity symbols
     */
    async getAllStocks(): Promise<any[]> {
        const cacheKey = 'nse:all-stocks';
        const cached = await cache.get<any[]>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            const response = await this.client.get('/api/equity-stockIndices?index=SECURITIES%20IN%20F%26O');
            const stocks = response.data?.data || [];

            // Cache for 1 day
            await cache.set(cacheKey, stocks, 86400);

            return stocks;
        } catch (error) {
            console.error('Error fetching all stocks:', error);
            return [];
        }
    }

    /**
     * Get quote for a specific symbol
     */
    async getQuote(symbol: string): Promise<any | null> {
        const cacheKey = `nse:quote:${symbol}`;
        const cached = await cache.get<any>(cacheKey);

        // Cache for 15 minutes (matching data delay)
        if (cached) {
            return cached;
        }

        try {
            const response = await this.client.get(`/api/quote-equity?symbol=${encodeURIComponent(symbol)}`);
            const quote = response.data;

            // Cache for 15 minutes
            await cache.set(cacheKey, quote, 900);

            return quote;
        } catch (error) {
            console.error(`Error fetching quote for ${symbol}:`, error);
            return null;
        }
    }

    /**
     * Get historical data for a symbol
     * @param symbol Stock symbol
     * @param from Start date (YYYY-MM-DD)
     * @param to End date (YYYY-MM-DD)
     */
    async getHistoricalData(symbol: string, from: string, to: string): Promise<any[]> {
        const cacheKey = `nse:historical:${symbol}:${from}:${to}`;
        const cached = await cache.get<any[]>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            // NSE historical data API
            const url = `/api/historical/cm/equity?symbol=${encodeURIComponent(symbol)}&series=[%22EQ%22]&from=${from}&to=${to}`;
            const response = await this.client.get(url);
            const data = response.data?.data || [];

            // Cache for 1 day (historical data doesn't change)
            await cache.set(cacheKey, data, 86400);

            return data;
        } catch (error) {
            console.error(`Error fetching historical data for ${symbol}:`, error);
            return [];
        }
    }

    /**
     * Get market status
     */
    async getMarketStatus(): Promise<any | null> {
        const cacheKey = 'nse:market-status';
        const cached = await cache.get<any>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            const response = await this.client.get('/api/marketStatus');
            const status = response.data;

            // Cache for 1 minute
            await cache.set(cacheKey, status, 60);

            return status;
        } catch (error) {
            console.error('Error fetching market status:', error);
            return null;
        }
    }

    /**
     * Get index data (NIFTY 50, BANK NIFTY, etc.)
     */
    async getIndexData(indexName: string = 'NIFTY 50'): Promise<any | null> {
        const cacheKey = `nse:index:${indexName}`;
        const cached = await cache.get<any>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            const response = await this.client.get(`/api/equity-stockIndices?index=${encodeURIComponent(indexName)}`);
            const indexData = response.data;

            // Cache for 15 minutes
            await cache.set(cacheKey, indexData, 900);

            return indexData;
        } catch (error) {
            console.error(`Error fetching index data for ${indexName}:`, error);
            return null;
        }
    }

    /**
     * Get top gainers
     */
    async getTopGainers(): Promise<any[]> {
        const cacheKey = 'nse:top-gainers';
        const cached = await cache.get<any[]>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            const response = await this.client.get('/api/live-analysis-variations?index=gainers');
            const gainers = response.data?.data || [];

            // Cache for 15 minutes
            await cache.set(cacheKey, gainers, 900);

            return gainers;
        } catch (error) {
            console.error('Error fetching top gainers:', error);
            return [];
        }
    }

    /**
     * Get top losers
     */
    async getTopLosers(): Promise<any[]> {
        const cacheKey = 'nse:top-losers';
        const cached = await cache.get<any[]>(cacheKey);

        if (cached) {
            return cached;
        }

        try {
            const response = await this.client.get('/api/live-analysis-variations?index=losers');
            const losers = response.data?.data || [];

            // Cache for 15 minutes
            await cache.set(cacheKey, losers, 900);

            return losers;
        } catch (error) {
            console.error('Error fetching top losers:', error);
            return [];
        }
    }
}

// Export singleton instance
export const nseClient = new NSEClient();
export default nseClient;
