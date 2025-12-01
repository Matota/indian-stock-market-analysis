import { NextResponse } from 'next/server';
import { fundamentalService } from '@/services/fundamental-service';

/**
 * GET /api/fundamentals/[symbol]
 * Get fundamental data for a stock
 */
export async function GET(
    request: Request,
    { params }: { params: { symbol: string } }
) {
    try {
        const { symbol } = params;

        const healthScore = await fundamentalService.calculateHealthScore(symbol);

        if (!healthScore) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'No fundamental data available for this stock',
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: {
                symbol,
                healthScore,
            },
        });
    } catch (error) {
        console.error('Fundamentals API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to get fundamental data',
            },
            { status: 500 }
        );
    }
}
