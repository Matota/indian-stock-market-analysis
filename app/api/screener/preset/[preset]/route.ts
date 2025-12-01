import { NextResponse } from 'next/server';
import { screenerService } from '@/services/screener-service';

export async function GET(
    request: Request,
    { params }: { params: { preset: string } }
) {
    try {
        const { preset } = params;

        let results;

        switch (preset) {
            case 'quality':
                results = await screenerService.qualityStocks();
                break;

            case 'growth':
                results = await screenerService.growthStocks();
                break;

            case 'value':
                results = await screenerService.valueStocks();
                break;

            case 'dividend':
                results = await screenerService.dividendStocks();
                break;

            default:
                return NextResponse.json(
                    {
                        success: false,
                        error: 'Invalid preset. Available: quality, growth, value, dividend',
                    },
                    { status: 400 }
                );
        }

        return NextResponse.json({
            success: true,
            data: {
                preset,
                count: results.length,
                results,
            },
        });
    } catch (error) {
        console.error('Preset screener API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to run preset screener',
            },
            { status: 500 }
        );
    }
}
