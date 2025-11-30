import { NextResponse } from 'next/server';
import { nseClient } from '@/lib/api/nse-client';

export async function GET() {
    try {
        const [gainers, losers, nifty50] = await Promise.all([
            nseClient.getTopGainers(),
            nseClient.getTopLosers(),
            nseClient.getIndexData('NIFTY 50'),
        ]);

        return NextResponse.json({
            success: true,
            data: {
                nifty50,
                topGainers: gainers.slice(0, 10),
                topLosers: losers.slice(0, 10),
            },
        });
    } catch (error) {
        console.error('Market overview API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch market overview',
            },
            { status: 500 }
        );
    }
}
