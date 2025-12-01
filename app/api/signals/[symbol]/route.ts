import { NextResponse } from 'next/server';
import { signalService } from '@/services/signal-service';

/**
 * GET /api/signals/[symbol]
 * Get trading signal for a specific stock
 */
export async function GET(
    request: Request,
    { params }: { params: { symbol: string } }
) {
    try {
        const { symbol } = params;

        const signal = await signalService.generateSignal(symbol);

        if (!signal) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'No signal available for this stock',
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: signal,
        });
    } catch (error) {
        console.error('Signal API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to generate signal',
            },
            { status: 500 }
        );
    }
}
