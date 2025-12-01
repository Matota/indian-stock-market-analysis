import { NextResponse } from 'next/server';
import { scannerService } from '@/services/scanner-service';

export async function GET(
    request: Request,
    { params }: { params: { preset: string } }
) {
    try {
        const { preset } = params;

        let results;

        switch (preset) {
            case 'momentum-breakout':
                results = await scannerService.momentumBreakout();
                break;

            case 'oversold-bounce':
                results = await scannerService.oversoldBounce();
                break;

            case 'strong-uptrend':
                results = await scannerService.strongUptrend();
                break;

            case 'trend-reversal':
                results = await scannerService.trendReversal();
                break;

            default:
                return NextResponse.json(
                    {
                        success: false,
                        error: 'Invalid preset. Available: momentum-breakout, oversold-bounce, strong-uptrend, trend-reversal',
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
        console.error('Preset scanner API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to run preset scanner',
            },
            { status: 500 }
        );
    }
}
