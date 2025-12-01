import { NextResponse } from 'next/server';
import { screenerService } from '@/services/screener-service';

/**
 * POST /api/screener/screen
 * Screen stocks with custom criteria
 */
export async function POST(request: Request) {
    try {
        const criteria = await request.json();

        const results = await screenerService.screenStocks(criteria);

        return NextResponse.json({
            success: true,
            data: {
                count: results.length,
                results,
            },
        });
    } catch (error) {
        console.error('Screener API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to screen stocks',
            },
            { status: 500 }
        );
    }
}

/**
 * GET /api/screener/screen
 * Get available screener presets
 */
export async function GET() {
    return NextResponse.json({
        success: true,
        data: {
            presets: [
                {
                    id: 'quality',
                    name: 'Quality Stocks',
                    description: 'High ROE, ROCE, low debt, strong financial health',
                },
                {
                    id: 'growth',
                    name: 'Growth Stocks',
                    description: 'High sales and profit growth',
                },
                {
                    id: 'value',
                    name: 'Value Stocks',
                    description: 'Low P/E, P/B with good fundamentals',
                },
                {
                    id: 'dividend',
                    name: 'Dividend Stocks',
                    description: 'High dividend yield with financial stability',
                },
            ],
        },
    });
}
