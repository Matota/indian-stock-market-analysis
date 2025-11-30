import { NextResponse } from 'next/server';
import { priceService } from '@/services/price-service';

export async function GET(
    request: Request,
    { params }: { params: { symbol: string } }
) {
    try {
        const { symbol } = params;
        const { searchParams } = new URL(request.url);

        const timeframe = searchParams.get('timeframe') || '1day';
        const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 100;
        const from = searchParams.get('from') ? new Date(searchParams.get('from')!) : undefined;
        const to = searchParams.get('to') ? new Date(searchParams.get('to')!) : undefined;

        const priceData = await priceService.getPriceData(symbol, timeframe, {
            from,
            to,
            limit,
        });

        return NextResponse.json({
            success: true,
            data: {
                symbol,
                timeframe,
                count: priceData.length,
                prices: priceData,
            },
        });
    } catch (error) {
        console.error('Price data API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to fetch price data',
            },
            { status: 500 }
        );
    }
}
