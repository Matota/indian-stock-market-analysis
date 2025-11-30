import { NextResponse } from 'next/server';
import { nseClient } from '@/lib/api/nse-client';

export async function GET(
    request: Request,
    { params }: { params: { symbol: string } }
) {
    try {
        const { symbol } = params;
        const quote = await nseClient.getQuote(symbol);

        if (!quote) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Stock not found',
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: quote,
        });
    } catch (error) {
        console.error('Stock quote API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch stock quote',
            },
            { status: 500 }
        );
    }
}
