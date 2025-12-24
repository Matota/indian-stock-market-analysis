/**
 * Test Alpha Vantage integration
 */
import { alphaVantageClient } from './lib/api/alphavantage-client';
import { priceService } from './services/price-service';

async function testAlphaVantage() {
    console.log('=== Testing Alpha Vantage Integration ===\n');

    // Test 1: Get historical data for RELIANCE
    console.log('1. Testing historical data for RELIANCE...');
    try {
        const data = await alphaVantageClient.getDailyData('RELIANCE', 'compact');
        console.log(`✓ Fetched ${data.length} data points`);

        if (data.length > 0) {
            console.log('First data point:', data[0]);
            console.log(`Latest price: ₹${data[0].close}`);
        }
    } catch (error: any) {
        console.error('✗ Historical data error:', error.message);
    }

    // Test 2: Get current quote
    console.log('\n2. Testing current quote for TCS...');
    try {
        const quote = await alphaVantageClient.getQuote('TCS');
        if (quote) {
            console.log('✓ Quote fetched successfully');
            console.log('Quote details:', quote);
        } else {
            console.log('⚠ No quote data returned');
        }
    } catch (error: any) {
        console.error('✗ Quote error:', error.message);
    }

    // Test 3: Test with PriceService
    console.log('\n3. Testing PriceService.fetchHistoricalData for INFY...');
    try {
        const count = await priceService.fetchHistoricalData('INFY', 1);
        console.log(`✓ Stored ${count} data points for INFY  `);
    } catch (error: any) {
        console.error('✗ PriceService error:', error.message);
    }

    console.log('\n=== Test Complete ===');
    console.log('\nNote: With demo API key, you may hit rate limits.');
    console.log('Get a free API key from: https://www.alphavantage.co/support/#api-key');

    process.exit(0);
}

testAlphaVantage().catch(console.error);
