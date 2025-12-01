import { NextResponse } from 'next/server';
import { signalService } from '@/services/signal-service';

/**
 * GET /api/signals/top/sell
 * Get top sell signals
 */
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20;

        const signals = await signalService.getTopSellSignals(limit);

        return NextResponse.json({
            success: true,
            data: {
                count: signals.length,
                signals,
            },
        });
    } catch (error) {
        console.error('Top sell signals API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to get top sell signals',
            },
            { status: 500 }
        );
    }
}
