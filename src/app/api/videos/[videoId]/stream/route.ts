import { NextRequest, NextResponse } from 'next/server';

const LAMBDA_URL = 'https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws';

export async function GET(
  request: NextRequest,
  { params }: { params: { videoId: string } }
) {
  try {
    const videoId = params.videoId;
    
    if (!LAMBDA_URL) {
      return NextResponse.json({ error: 'Lambda URL not configured' }, { status: 500 });
    }

    const response = await fetch(`${LAMBDA_URL}/status/${videoId}`, {
      cache: 'no-store'
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    const data = await response.json();
    
    if (!data.video?.url) {
      return NextResponse.json({ error: 'Video URL not available' }, { status: 404 });
    }

    return NextResponse.redirect(data.video.url);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to stream video' }, { status: 500 });
  }
}
