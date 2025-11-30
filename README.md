# Indian Stock Market Analysis Platform

A comprehensive web-based stock market analysis application for Indian markets (NSE/BSE) featuring technical analysis, fundamental analysis, and real-time alerts.

![Status](https://img.shields.io/badge/status-active-success.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

## 🚀 Features

### 📈 Technical Analysis
- **17 Technical Indicators**: RSI, MACD, Bollinger Bands, SMA, EMA, VWAP, ATR, OBV, CMF, and more
- **Multi-timeframe Charts**: 1min, 5min, 15min, 1hour, 1day
- **Momentum Scanner**: Identify trading opportunities
- **Signal Generation**: Buy/sell signals with confidence scoring

### 💼 Fundamental Analysis
- **Advanced Stock Screener**: 20+ filters for finding quality stocks
- **Financial Health Scoring**: Composite scoring based on profitability, growth, and stability
- **Peer Comparison**: Compare stocks within sectors
- **Shareholding Analysis**: Track promoter, FII, and DII holdings

### 🔔 Real-Time Alerts
- **Price Alerts**: Target price notifications
- **Technical Alerts**: Indicator-based alerts (RSI, MACD crossovers)
- **Fundamental Alerts**: Corporate announcements and events
- **Multi-channel Notifications**: In-app, email, and webhook support

### 📊 Data Coverage
- **~2000 NSE Stocks**: Complete coverage of NSE equities
- **2 Years Historical Data**: Daily OHLCV data
- **15-minute Delayed Data**: NSE Official APIs (free tier)
- **Multiple Timeframes**: From 1-minute to daily candles

## 🛠️ Tech Stack

**Frontend**
- Next.js 14 with TypeScript
- Tailwind CSS for styling
- TradingView Lightweight Charts
- Zustand for state management

**Backend**
- Node.js with Express.js
- Prisma ORM
- PostgreSQL 15
- Redis 7 for caching

**Data Processing**
- Custom technical indicator library
- NSE API integration
- Real-time data sync with caching

## 📋 Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- Git

## 🚀 Quick Start

### 1. Clone the repository

```bash
git clone <repository-url>
cd charged-singularity
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

```bash
cp .env.example .env
```

Edit `.env` with your configuration.

### 4. Start Docker services

```bash
docker-compose up -d
```

This starts PostgreSQL and Redis containers.

### 5. Initialize database

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push
```

### 6. Populate data

**Quick test (10 stocks):**
```bash
npm run init-db
```

**Full initialization (all ~2000 stocks):**
```bash
npm run init-db:full
```
⚠️ This will take several hours!

### 7. Start development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   │   ├── admin/         # Admin endpoints
│   │   ├── market/        # Market data endpoints
│   │   └── stocks/        # Stock-specific endpoints
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Home page
├── components/            # React components (to be added)
├── lib/                   # Utility libraries
│   ├── api/              # API clients
│   │   └── nse-client.ts # NSE API integration
│   ├── cache/            # Redis cache utilities
│   ├── db/               # Database utilities
│   └── indicators/       # Technical indicator calculations
│       ├── momentum.ts   # RSI, MACD, Stochastic, ROC
│       ├── trend.ts      # SMA, EMA, VWAP
│       ├── volatility.ts # Bollinger Bands, ATR
│       └── volume.ts     # Volume indicators
├── services/              # Business logic services
│   ├── stock-service.ts
│   ├── price-service.ts
│   ├── indicator-service.ts
│   └── data-sync-service.ts
├── scripts/              # Utility scripts
│   └── init-db.ts       # Database initialization
├── prisma/              # Database schema
│   └── schema.prisma
└── docker-compose.yml   # Docker configuration
```

## 🔌 API Endpoints

### Market Data
- `GET /api/market/status` - Market status
- `GET /api/market/overview` - Market overview with indices

### Stocks
- `GET /api/stocks` - List all stocks (with pagination)
- `GET /api/stocks/[symbol]` - Get stock quote
- `GET /api/stocks/[symbol]/price` - Historical price data
- `GET /api/stocks/[symbol]/indicators` - Technical indicators
- `POST /api/stocks/[symbol]/indicators` - Calculate and store indicators

### Admin
- `GET /api/admin/init-db` - Database initialization status
- `POST /api/admin/init-db` - Initialize database

## 📊 Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Start production server
npm run lint         # Run ESLint

# Database
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:migrate   # Run migrations
npm run db:studio    # Open Prisma Studio

# Data initialization
npm run init-db           # Quick init (10 stocks)
npm run init-db:full      # Full init (all stocks)
npm run init-db:stocks    # Sync stocks only
```

## 🧪 Testing the Application

### Test API Endpoints

```bash
# Get database status
curl http://localhost:3000/api/admin/init-db

# List all stocks
curl http://localhost:3000/api/stocks

# Get price data
curl "http://localhost:3000/api/stocks/RELIANCE/price?limit=10"

# Calculate indicators
curl -X POST http://localhost:3000/api/stocks/RELIANCE/indicators

# Get indicators
curl http://localhost:3000/api/stocks/RELIANCE/indicators
```

## 📈 Technical Indicators

### Momentum (4 indicators)
- RSI (Relative Strength Index)
- MACD (Moving Average Convergence Divergence)
- Stochastic Oscillator
- Rate of Change (ROC)

### Trend (7 indicators)
- SMA (20, 50, 200 periods)
- EMA (20, 50 periods)
- VWAP (Volume Weighted Average Price)
- Crossover Detection

### Volatility (4 indicators)
- Bollinger Bands (Upper, Middle, Lower)
- ATR (Average True Range)
- Bollinger Band Width
- Bollinger Band %B

### Volume (5 indicators)
- Volume Moving Average
- OBV (On-Balance Volume)
- CMF (Chaikin Money Flow)
- Volume ROC
- Volume Spike Detection

**Total: 17 Technical Indicators**

## 🗺️ Roadmap

### ✅ Completed
- [x] Phase 1: Foundation & Infrastructure
- [x] Phase 2: Data Layer with Services
- [x] Phase 3: Technical Indicators (17 indicators)

### 🚧 In Progress
- [ ] Momentum Scanner
- [ ] Signal Generation Engine

### ⏳ Planned
- [ ] Phase 4: Fundamental Analysis
- [ ] Phase 5: Real-Time Alerts System
- [ ] Phase 6: Dashboard UI Components
- [ ] Phase 7: Chart Visualization
- [ ] Phase 8: Mobile App

## 🔒 Security & Compliance

- User authentication with JWT
- API rate limiting
- Data encryption for sensitive information
- SEBI compliance considerations
- **Disclaimer**: This application is for educational purposes only and does NOT constitute financial advice

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## ⚠️ Disclaimer

This application is for educational and informational purposes only. It does NOT constitute financial advice, investment advice, trading advice, or any other sort of advice. You should not treat any of the application's content as such. The application does not execute trades directly. Always consult with a qualified financial advisor before making investment decisions.

## 📧 Contact

For questions or support, please open an issue in the repository.

---

**Built with ❤️ for the Indian stock market community**
