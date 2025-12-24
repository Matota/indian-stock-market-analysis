import axios from 'axios';

/**
 * Alpha Vantage Client for stock market data
 * NSE stocks use Bombay Stock Exchange (BSE) suffix
 * Free tier: 25 API calls per day
 */
class AlphaVantageClient {
    private baseURL: string;

    constructor() {
        this.baseURL = 'https://www.alphavantage.co/query';
    }

    private getApiKey(): string {
        const key = process.env.ALPHA_VANTAGE_API_KEY;
        if (!key || key === 'demo') {
            console.warn('⚠️ Alpha Vantage API key not found or is demo');
        }
        return key || 'demo';
    }

    /**
     * Get daily historical data for a stock
     * @param symbol Stock symbol
     * @param outputSize 'compact' (100 data points) or 'full' (20+ years)
     */
    async getDailyData(symbol: string, outputSize: 'compact' | 'full' = 'full') {
        try {
            const apiKey = this.getApiKey();
            console.log(`[AlphaVantage] Fetching data for ${symbol} with key ending in ...${apiKey.slice(-4)}`);

            const response = await axios.get(this.baseURL, {
                params: {
                    function: 'TIME_SERIES_DAILY',
                    symbol: `${symbol}.BSE`, // BSE suffix for Indian stocks
                    apikey: apiKey,
                    outputsize: outputSize,
                },
            });

            const data = response.data;

            // Debug logging
            if (data['Error Message']) {
                console.error(`[AlphaVantage] Error: ${data['Error Message']}`);
                return [];
            }

            if (data['Information']) {
                console.log(`[AlphaVantage] API Information for ${symbol}: ${JSON.stringify(data['Information'])}`);
                return [];
            }

            const timeSeries = data['Time Series (Daily)'];
            if (!timeSeries) {
                console.log(`[AlphaVantage] No Time Series found. Keys: ${Object.keys(data).join(', ')}`);
                if (data['Note']) console.warn(`[AlphaVantage] Note: ${data['Note']}`);
                return [];
            }

            console.log(`[AlphaVantage] Found ${Object.keys(timeSeries).length} data points`);

            // Convert to array format
            const result = Object.entries(timeSeries).map(([date, values]: [string, any]) => ({
                date: new Date(date),
                open: parseFloat(values['1. open']),
                high: parseFloat(values['2. high']),
                low: parseFloat(values['3. low']),
                close: parseFloat(values['4. close']),
                volume: parseInt(values['5. volume']),
            }));

            return result;
        } catch (error) {
            console.error(`Error fetching Alpha Vantage data for ${symbol}:`, error);
            return [];
        }
    }

    /**
     * Get current quote for a stock
     * @param symbol Stock symbol
     */
    async getQuote(symbol: string) {
        try {
            const apiKey = this.getApiKey();
            const response = await axios.get(this.baseURL, {
                params: {
                    function: 'GLOBAL_QUOTE',
                    symbol: `${symbol}.BSE`,
                    apikey: apiKey,
                },
            });

            const data = response.data;
            if (data['Information']) {
                console.log(`[AlphaVantage] API Information for Quote ${symbol}: ${JSON.stringify(data['Information'])}`);
                return null;
            }

            const quote = data['Global Quote'];
            if (!quote) {
                return null;
            }

            return {
                symbol: quote['01. symbol'],
                open: parseFloat(quote['02. open']),
                high: parseFloat(quote['03. high']),
                low: parseFloat(quote['04. low']),
                price: parseFloat(quote['05. price']),
                volume: parseInt(quote['06. volume']),
                latestTradingDay: quote['07. latest trading day'],
                previousClose: parseFloat(quote['08. previous close']),
                change: parseFloat(quote['09. change']),
                changePercent: quote['10. change percent'],
            };
        } catch (error) {
            console.error(`Error fetching Alpha Vantage quote for ${symbol}:`, error);
            return null;
        }
    }

    /**
     * Search for stocks
     * @param keywords Search keywords
     */
    async search(keywords: string) {
        try {
            const apiKey = this.getApiKey();
            const response = await axios.get(this.baseURL, {
                params: {
                    function: 'SYMBOL_SEARCH',
                    keywords,
                    apikey: apiKey,
                },
            });

            return response.data.bestMatches || [];
        } catch (error) {
            console.error('Error searching Alpha Vantage:', error);
            return [];
        }
    }
}

export const alphaVantageClient = new AlphaVantageClient();
export default alphaVantageClient;
