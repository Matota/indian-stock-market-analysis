import { NextResponse } from 'next/server';
import { stockService } from '@/services/stock-service';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const sector = searchParams.get('sector') || undefined;
        const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
        const offset = searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : undefined;

        const stocks = await stockService.getAllStocks({ sector, limit, offset });
        const total = await stockService.getStockCount(sector);

        return NextResponse.json({
            success: true,
            data: {
                stocks,
                total,
                limit,
                offset,
            },
        });
    } catch (error) {
        console.error('Stocks API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch stocks',
            },
            { status: 500 }
        );
    }
}
