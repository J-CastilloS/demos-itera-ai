import { NextResponse } from 'next/server';

const LAMBDA_URL = 'https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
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
