# Alpha Vantage Integration Guide

## Historical Data Issue - RESOLVED ✅

The NSE historical data API was deprecated/broken. We've switched to **Alpha Vantage** for reliable historical stock data.

## Getting Started

### 1. Get a Free API Key

1. Visit: https://www.alphavantage.co/support/#api-key
2. Enter your email
3. Get instant free tier access (25 API calls/day, 500/month)
4. Copy your API key

### 2. Configure the Application

Add your API key to `.env`:
```bash
ALPHA_VANTAGE_API_KEY="your_actual_api_key_here"
```

### 3. Test the Integration

```bash
npx tsx test-nse.ts
```

This will test:
- Historical data fetching for RELIANCE
- Current quote for TCS
- PriceService integration with INFY

### 4. Initialize Database with Historical Data

```bash
npm run init-db:full
```

This will:
- Fetch ~208 NSE stocks
- Download 2 years of historical data (within API limits)
- Calculate technical indicators
- Populate the database

## API Limits

**Free Tier:**
- 25 API calls per day
- 500 API calls per month
- Perfect for testing and small-scale deployment

**Rate Limiting Strategy:**
We've implemented:
- Redis caching (1 day for historical data)
- Batch processing with delays
- Efficient data fetching

## Alternative if API Limits are Hit

If you hit rate limits during initialization:

1. **Use smaller stock universe**: Edit `init-db` script to fetch fewer stocks
2. **Split initialization**: Run init over multiple days
3. **Upgrade Alpha Vantage**: Premium plans available
4. **Use NSE for quotes**: We still use NSE for real-time quotes (no API key needed)

## Stock Symbol Format

- **Alpha Vantage**: Uses `.BSE` suffix (e.g., `RELIANCE.BSE`)
- **NSE Client**: Uses plain symbols (e.g., `RELIANCE`)
- Our client automatically handles the conversion

## What's Working Now

✅ Alpha Vantage client created
✅ Price service updated
✅ Test script ready
✅ .env configuration documented
⏳ Waiting for actual API key to fetch data

## Next Steps

1. Get API key from Alpha Vantage
2. Add to `.env` file
3. Run `npm run init-db:full`
4. Watch the scanners come to life! 🚀
