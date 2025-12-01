import { NextResponse } from 'next/server';
import { fundamentalService } from '@/services/fundamental-service';

/**
 * GET /api/fundamentals/top-stocks
 * Get stocks with highest fundamental health scores
 */
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20;

        const topStocks = await fundamentalService.getTopHealthScores(limit);

        return NextResponse.json({
            success: true,
            data: {
                count: topStocks.length,
                stocks: topStocks,
            },
        });
    } catch (error) {
        console.error('Top stocks API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to get top stocks by health score',
            },
            { status: 500 }
        );
    }
}
