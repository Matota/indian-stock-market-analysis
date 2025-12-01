# Scanner & Signal Generation - Documentation

## Overview

Phase 3.5 adds momentum scanning and signal generation capabilities to identify trading opportunities based on technical indicators.

## New Services

### 1. Scanner Service
**File:** `services/scanner-service.ts`

The scanner service provides flexible stock screening based on multiple technical criteria.

**Key Features:**
- Flexible criteria filtering (RSI, MACD, SMA, Bollinger Bands, volume)
- Scoring system (0-100) to rank stocks
- Support for sector filtering
- Pagination support
- Result caching for performance

**Predefined Scanners:**
1. **Momentum Breakout**: Strong momentum with bullish MACD and volume spike
2. **Oversold Bounce**: RSI < 35, at lower Bollinger Band
3. **Strong Uptrend**: Price above all SMAs (20, 50, 200) with golden cross
4. **Trend Reversal**: Oversold with bullish MACD crossover

### 2. Signal Service
**File:** `services/signal-service.ts`

Generates BUY/SELL/HOLD signals with confidence scores based on multiple technical indicators.

**Signal Logic:**
- Analyzes 7+ indicators (RSI, MACD, SMAs, Bollinger Bands, Volume)
- Calculates buy score vs sell score
- Determines signal strength (STRONG, MODERATE, WEAK)
- Provides confidence percentage (0-100)
- Lists specific reasons for each signal

**Signal Types:**
- **BUY**: When buy score > sell score + 20
- **SELL**: When sell score > buy score + 20
- **HOLD**: Mixed signals, no clear trend

## New API Endpoints

### Scanner Endpoints

#### 1. Custom Scanner
```
POST /api/scanner/scan
```

**Request Body Example:**
```json
{
  "rsi": { "min": 40, "max": 70 },
  "macd": { "bullish": true },
  "priceAboveSMA": [20, 50],
  "volumeSpike": true,
  "sectors": ["Technology", "Finance"],
  "limit": 20
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "count": 15,
    "results": [
      {
        "symbol": "RELIANCE",
        "name": "Reliance Industries",
        "sector": "Oil & Gas",
        "currentPrice": 2450.50,
        "priceChange": 25.30,
        "priceChangePercent": 1.04,
        "volume": 5234567,
        "indicators": {
          "rsi": 62.3,
          "macd": 45.2,
          "sma20": 2420.0,
          "sma50": 2380.0
        },
        "score": 75,
        "signals": [
          "Bullish MACD",
          "Price > SMA20",
          "Volume Spike (2x)"
        ]
      }
    ]
  }
}
```

#### 2. Get Available Presets
```
GET /api/scanner/scan
```

Returns list of available scanner presets.

#### 3. Run Preset Scanner
```
GET /api/scanner/preset/:preset
```

**Available Presets:**
- `momentum-breakout`
- `oversold-bounce`
- `strong-uptrend`
- `trend-reversal`

**Example:**
```bash
curl http://localhost:3000/api/scanner/preset/momentum-breakout
```

### Signal Endpoints

#### 1. Get Signal for Stock
```
GET /api/signals/:symbol
```

**Example:**
```bash
curl http://localhost:3000/api/signals/RELIANCE
```

**Response:**
```json
{
  "success": true,
  "data": {
    "symbol": "RELIANCE",
    "signal": "BUY",
    "strength": "STRONG",
    "confidence": 78,
    "reasons": [
      "RSI Neutral (40-60)",
      "Bullish MACD Crossover",
      "Price > SMA20 (Short-term Bullish)",
      "Price > SMA50 (Medium-term Bullish)",
      "Golden Cross (SMA50 > SMA200)",
      "High Volume Confirms Bullish Trend"
    ],
    "indicators": {
      "rsi": 58.2,
      "macd": 12.5,
      "macdSignal": 8.3,
      "sma20": 2420.0,
      "sma50": 2380.0,
      "sma200": 2250.0,
      "price": 2450.50
    },
    "timestamp": "2025-12-01T15:56:06.000Z"
  }
}
```

#### 2. Top Buy Signals
```
GET /api/signals/top/buy?limit=20
```

Returns top buy signals sorted by confidence.

#### 3. Top Sell Signals
```
GET /api/signals/top/sell?limit=20
```

Returns top sell signals sorted by confidence.

## Scanner Criteria Reference

### Price Filters
- `minPrice`: Minimum stock price
- `maxPrice`: Maximum stock price
- `priceChangePercent`: { min, max } - Daily price change %

### Momentum Indicators
- `rsi`: { min, max } - RSI range (0-100)
- `macd`: { bullish, bearish } - MACD direction

### Trend Indicators
- `priceAboveSMA`: [20, 50, 200] - Price must be above specified SMAs
- `priceBelowSMA`: [20, 50, 200] - Price must be below specified SMAs
- `goldenCross`: true - SMA50 > SMA200
- `deathCross`: true - SMA50 < SMA200

### Volatility
- `bollingerBand`: 'upper' | 'middle' | 'lower' | 'breakout'
- `atr`: { min, max } - ATR range

### Volume
- `volumeSpike`: true - Volume > 2x average
- `obvRising`: true - On-Balance Volume trending up

### Other
- `sectors`: ['Technology', 'Finance'] - Filter by sectors
- `limit`: 50 - Max results
- `offset`: 0 - Pagination offset

## Usage Examples

### Example 1: Find Oversold Stocks
```bash
curl -X POST http://localhost:3000/api/scanner/scan \
  -H "Content-Type: application/json" \
  -d '{
    "rsi": { "max": 30 },
    "bollingerBand": "lower",
    "limit": 10
  }'
```

### Example 2: Find Strong Uptrend Stocks
```bash
curl http://localhost:3000/api/scanner/preset/strong-uptrend
```

### Example 3: Get Signal for Specific Stock
```bash
curl http://localhost:3000/api/signals/TCS
```

### Example 4: Get Top 10 Buy Signals
```bash
curl http://localhost:3000/api/signals/top/buy?limit=10
```

## Performance Notes

- All scanner results are cached for 5 minutes
- Signals are cached for 15 minutes per stock
- Top signals are cached for 10 minutes
- Batch operations are limited to prevent server overload

## Next Steps

- Build UI components for scanner interface
- Add real-time scanner updates via WebSocket
- Implement custom scanner builder
- Add backtesting capabilities
