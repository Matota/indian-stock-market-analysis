import { NextResponse } from 'next/server';
import { fundamentalService } from '@/services/fundamental-service';

/**
 * GET /api/fundamentals/[symbol]/peers
 * Get peer comparison for a stock
 */
export async function GET(
    request: Request,
    { params }: { params: { symbol: string } }
) {
    try {
        const { symbol } = params;

        const peerComparison = await fundamentalService.getPeerComparison(symbol);

        if (!peerComparison) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'No peer comparison data available for this stock',
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: peerComparison,
        });
    } catch (error) {
        console.error('Peer comparison API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to get peer comparison',
            },
            { status: 500 }
        );
    }
}
