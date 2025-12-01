import { NextResponse } from 'next/server';
import { scannerService } from '@/services/scanner-service';

/**
 * POST /api/scanner/scan
 * Scan stocks based on custom criteria
 */
export async function POST(request: Request) {
    try {
        const criteria = await request.json();

        const results = await scannerService.scanStocks(criteria);

        return NextResponse.json({
            success: true,
            data: {
                count: results.length,
                results,
            },
        });
    } catch (error) {
        console.error('Scanner API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to scan stocks',
            },
            { status: 500 }
        );
    }
}

/**
 * GET /api/scanner/scan
 * Get available scanner presets
 */
export async function GET() {
    return NextResponse.json({
        success: true,
        data: {
            presets: [
                {
                    id: 'momentum-breakout',
                    name: 'Momentum Breakout',
                    description: 'Strong momentum stocks with bullish MACD and high volume',
                },
                {
                    id: 'oversold-bounce',
                    name: 'Oversold Bounce',
                    description: 'Oversold stocks near lower Bollinger Band',
                },
                {
                    id: 'strong-uptrend',
                    name: 'Strong Uptrend',
                    description: 'Stocks in strong uptrend above all major SMAs',
                },
                {
                    id: 'trend-reversal',
                    name: 'Trend Reversal',
                    description: 'Potential trend reversal with bullish MACD',
                },
            ],
        },
    });
}
