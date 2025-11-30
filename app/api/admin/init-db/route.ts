import { NextResponse } from 'next/server';
import { dataSyncService } from '@/services/data-sync-service';

/**
 * Initialize database with stocks and historical data
 * 
 * Query parameters:
 * - mode: 'quick' | 'full' | 'stocks-only' (default: 'quick')
 * - limit: number of stocks to process (only for quick mode)
 */
export async function POST(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const mode = searchParams.get('mode') || 'quick';
        const limit = searchParams.get('limit');

        console.log(`Starting database initialization in ${mode} mode`);

        let result;

        switch (mode) {
            case 'full':
                result = await dataSyncService.fullInit();
                break;

            case 'stocks-only':
                result = await dataSyncService.syncStocksOnly();
                break;

            case 'quick':
            default:
                const stockLimit = limit ? parseInt(limit) : 10;
                result = await dataSyncService.quickInit(stockLimit);
                break;
        }

        return NextResponse.json({
            success: true,
            data: result,
        });
    } catch (error) {
        console.error('Database initialization error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Database initialization failed',
            },
            { status: 500 }
        );
    }
}

/**
 * Get initialization status
 */
export async function GET() {
    try {
        const { stockService } = await import('@/services/stock-service');
        const { priceService } = await import('@/services/price-service');

        const stockCount = await stockService.getStockCount();
        const sectors = await stockService.getAllSectors();

        // Get a sample stock to check if we have price data
        const stocks = await stockService.getAllStocks({ limit: 1 });
        let hasPriceData = false;

        if (stocks.length > 0) {
            const priceData = await priceService.getPriceData(stocks[0].symbol, '1day', { limit: 1 });
            hasPriceData = priceData.length > 0;
        }

        return NextResponse.json({
            success: true,
            data: {
                stockCount,
                sectorCount: sectors.length,
                hasPriceData,
                isInitialized: stockCount > 0 && hasPriceData,
            },
        });
    } catch (error) {
        console.error('Status check error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to check initialization status',
            },
            { status: 500 }
        );
    }
}
