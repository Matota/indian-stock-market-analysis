import { NextResponse } from 'next/server';
import { nseClient } from '@/lib/api/nse-client';

export async function GET() {
    try {
        const marketStatus = await nseClient.getMarketStatus();

        return NextResponse.json({
            success: true,
            data: marketStatus,
        });
    } catch (error) {
        console.error('Market status API error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch market status',
            },
            { status: 500 }
        );
    }
}
