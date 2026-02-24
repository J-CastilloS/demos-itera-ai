import { NextRequest, NextResponse } from 'next/server';

const LAMBDA_URL = process.env.NEXT_PUBLIC_LAMBDA_URL;

export async function DELETE(
  request: NextRequest,
  { params }: { params: { videoId: string } }
) {
  try {
    const { videoId } = params;

    if (!LAMBDA_URL) {
      return NextResponse.json({ error: 'Lambda URL not configured' }, { status: 500 });
    }

    const response = await fetch(`${LAMBDA_URL}/videos/${videoId}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json({ error }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
