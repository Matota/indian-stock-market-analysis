import { stockService } from './stock-service';
import { priceService } from './price-service';

/**
 * Data Sync Utility - Populate database with initial data
 */
export class DataSyncService {
    /**
     * Initialize database with all NSE stocks and historical data
     */
    async initializeDatabase(options?: {
        syncStocks?: boolean;
        fetchHistoricalData?: boolean;
        historicalYears?: number;
        stockLimit?: number;
    }) {
        const {
            syncStocks = true,
            fetchHistoricalData = true,
            historicalYears = 2,
            stockLimit,
        } = options || {};

        console.log('=== Starting Database Initialization ===');
        console.log(`Sync Stocks: ${syncStocks}`);
        console.log(`Fetch Historical Data: ${fetchHistoricalData}`);
        console.log(`Historical Years: ${historicalYears}`);
        console.log(`Stock Limit: ${stockLimit || 'All stocks'}`);
        console.log('');

        try {
            // Step 1: Sync all stocks
            if (syncStocks) {
                console.log('Step 1: Syncing all NSE stocks...');
                const stockCount = await stockService.syncAllStocks();
                console.log(`✓ Synced ${stockCount} stocks\n`);
            }

            // Step 2: Fetch historical data
            if (fetchHistoricalData) {
                console.log('Step 2: Fetching historical data...');

                const stocks = await stockService.getAllStocks({
                    limit: stockLimit,
                });

                console.log(`Fetching ${historicalYears} years of data for ${stocks.length} stocks`);
                console.log('This may take a while...\n');

                let successCount = 0;
                let errorCount = 0;

                for (let i = 0; i < stocks.length; i++) {
                    const stock = stocks[i];

                    try {
                        console.log(`[${i + 1}/${stocks.length}] Fetching data for ${stock.symbol}...`);

                        const dataPoints = await priceService.fetchHistoricalData(
                            stock.symbol,
                            historicalYears
                        );

                        if (dataPoints > 0) {
                            successCount++;
                            console.log(`✓ Stored ${dataPoints} data points for ${stock.symbol}`);
                        } else {
                            console.log(`⚠ No data available for ${stock.symbol}`);
                        }
                    } catch (error) {
                        errorCount++;
                        console.error(`✗ Error fetching data for ${stock.symbol}:`, error);
                    }

                    // Add delay to avoid rate limiting (important for NSE API)
                    if (i < stocks.length - 1) {
                        await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second delay
                    }
                }

                console.log('\n=== Historical Data Fetch Complete ===');
                console.log(`Success: ${successCount} stocks`);
                console.log(`Errors: ${errorCount} stocks`);
                console.log(`Total: ${stocks.length} stocks\n`);
            }

            console.log('=== Database Initialization Complete ===');

            return {
                success: true,
                message: 'Database initialized successfully',
            };
        } catch (error) {
            console.error('Database initialization failed:', error);
            throw error;
        }
    }

    /**
     * Quick initialization with limited stocks (for testing)
     */
    async quickInit(stockCount: number = 10) {
        console.log(`=== Quick Initialization (${stockCount} stocks) ===\n`);

        return this.initializeDatabase({
            syncStocks: true,
            fetchHistoricalData: true,
            historicalYears: 1, // Only 1 year for quick init
            stockLimit: stockCount,
        });
    }

    /**
     * Full initialization with all stocks
     */
    async fullInit() {
        console.log('=== Full Initialization (All NSE stocks) ===\n');
        console.log('⚠️  WARNING: This will take several hours to complete!');
        console.log('Consider running this as a background job.\n');

        return this.initializeDatabase({
            syncStocks: true,
            fetchHistoricalData: true,
            historicalYears: 2,
            stockLimit: undefined, // All stocks
        });
    }

    /**
     * Sync stocks only (no historical data)
     */
    async syncStocksOnly() {
        console.log('=== Syncing Stocks Only ===\n');

        return this.initializeDatabase({
            syncStocks: true,
            fetchHistoricalData: false,
        });
    }
}

export const dataSyncService = new DataSyncService();
export default dataSyncService;
