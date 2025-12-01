import { NextResponse } from 'next/server';
import { signalService } from '@/services/signal-service';

/**
 * GET /api/signals/top/buy
 * Get top buy signals
 */
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20;

        const signals = await signalService.getTopBuySignals(limit);

        return NextResponse.json({
            success: true,
            data: {
                count: signals.length,
                signals,
            },
        });
    } catch (error) {
        console.error('Top buy signals API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to get top buy signals',
            },
            { status: 500 }
        );
    }
}
