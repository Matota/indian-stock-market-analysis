import 'dotenv/config';
import axios from 'axios';

async function debugAlphaVantage() {
    const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
    console.log('1. API Key loaded:', apiKey?.substring(0, 8) + '...');

    const symbol = 'RELIANCE.BSE';
    const url = 'https://www.alphavantage.co/query';

    console.log('\n2. Making API request...');
    console.log('   URL:', url);
    console.log('   Symbol:', symbol);
    console.log('   Function: TIME_SERIES_DAILY');

    try {
        const response = await axios.get(url, {
            params: {
                function: 'TIME_SERIES_DAILY',
                symbol,
                apikey: apiKey,
                outputsize: 'compact',
            },
        });

        console.log('\n3. Response received');
        console.log('   Status:', response.status);
        console.log('   Data keys:', Object.keys(response.data));

        const data = response.data;

        if (data['Error Message']) {
            console.log('\n❌ Error Message:', data['Error Message']);
            return;
        }

        if (data['Note']) {
            console.log('\n⚠️  Note:', data['Note']);
            return;
        }

        const timeSeries = data['Time Series (Daily)'];
        if (!timeSeries) {
            console.log('\n❌ No Time Series (Daily) found');
            console.log('   Available keys:', Object.keys(data));
            return;
        }

        const dataPoints = Object.keys(timeSeries).length;
        console.log('\n✅ SUCCESS!');
        console.log('   Data points found:', dataPoints);
        console.log('   First date:', Object.keys(timeSeries)[0]);
        console.log('   Sample data:', timeSeries[Object.keys(timeSeries)[0]]);

    } catch (error: any) {
        console.log('\n❌ Request failed');
        console.log('   Error:', error.message);
        if (error.response) {
            console.log('   Response status:', error.response.status);
            console.log('   Response data:', error.response.data);
        }
    }
}

debugAlphaVantage();
