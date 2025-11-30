import { NextResponse } from 'next/server';
import { indicatorService } from '@/services/indicator-service';

export async function GET(
    request: Request,
    { params }: { params: { symbol: string } }
) {
    try {
        const { symbol } = params;
        const { searchParams } = new URL(request.url);
        const timeframe = searchParams.get('timeframe') || '1day';

        const indicators = await indicatorService.getLatestIndicators(symbol, timeframe);

        if (!indicators) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'No indicators found for this stock',
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: {
                symbol,
                timeframe,
                indicators,
            },
        });
    } catch (error) {
        console.error('Indicators API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to fetch indicators',
            },
            { status: 500 }
        );
    }
}

/**
 * Calculate and store indicators for a stock
 */
export async function POST(
    request: Request,
    { params }: { params: { symbol: string } }
) {
    try {
        const { symbol } = params;
        const { searchParams } = new URL(request.url);
        const timeframe = searchParams.get('timeframe') || '1day';

        const count = await indicatorService.storeIndicators(symbol, timeframe);

        return NextResponse.json({
            success: true,
            data: {
                symbol,
                timeframe,
                indicatorsStored: count,
            },
        });
    } catch (error) {
        console.error('Store indicators API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to store indicators',
            },
            { status: 500 }
        );
    }
}
