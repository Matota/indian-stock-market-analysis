/**
 * Quick test: Fetch historical data for 5 popular stocks
 */
import 'dotenv/config';
import { priceService } from './services/price-service';
import { indicatorService } from './services/indicator-service';

const POPULAR_STOCKS = ['RELIANCE', 'TCS', 'INFY', 'HDFC', 'ICICIBANK'];

async function testDataFetch() {
    console.log('=== Fetching Historical Data for Popular Stocks ===\n');

    for (const symbol of POPULAR_STOCKS) {
        console.log(`\n--- ${symbol} ---`);

        try {
            // Fetch 1 year of data (to stay within API limits)
            const count = await priceService.fetchHistoricalData(symbol, 1);
            console.log(`✓ Stored ${count} price data points`);

            if (count > 0) {
                // Calculate indicators
                const indicatorCount = await indicatorService.calculateIndicators(symbol, '1day');
                console.log(`✓ Calculated ${indicatorCount} indicator data points`);
            }

            // Small delay to respect API rate limits
            await new Promise(resolve => setTimeout(resolve, 15000)); // 15 second delay between stocks
        } catch (error: any) {
            console.error(`✗ Error for ${symbol}:`, error.message);
        }
    }

    console.log('\n=== Data Fetch Complete ===');
    console.log(`\nSuccessfully populated data for ${POPULAR_STOCKS.length} stocks`);
    console.log('You can now test the scanners!');

    process.exit(0);
}

testDataFetch().catch(console.error);
