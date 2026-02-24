import { NextResponse } from 'next/server';

const LAMBDA_URL = process.env.NEXT_PUBLIC_LAMBDA_URL;

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    if (!LAMBDA_URL) {
      return NextResponse.json([]);
    }

    const response = await fetch(`${LAMBDA_URL}/videos`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      }
    });
    
    if (!response.ok) {
      return NextResponse.json([]);
    }

    const videos = await response.json();
    return NextResponse.json(videos, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      }
    });
  } catch (error) {
    return NextResponse.json([]);
  }
}
