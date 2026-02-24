import { NextRequest, NextResponse } from 'next/server';

const LAMBDA_URL = 'https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws';

export async function GET(
  request: NextRequest,
  { params }: { params: { videoId: string } }
) {
  try {
    const { videoId } = params;

    if (LAMBDA_URL) {
      const response = await fetch(`${LAMBDA_URL}/status/${videoId}`);
      const data = await response.json();
      return NextResponse.json(data);
    }

    // Fallback
    return NextResponse.json({
      video: { id: videoId, status: 'pending' },
      job: { status: 'IN_PROGRESS', detectedObjects: [] }
    });

  } catch (error: any) {
    console.error('Status error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
