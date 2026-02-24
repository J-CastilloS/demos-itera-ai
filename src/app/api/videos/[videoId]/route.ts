import { NextRequest, NextResponse } from 'next/server';

const LAMBDA_URL = 'https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws';

export async function DELETE(
  request: NextRequest,
  { params }: { params: { videoId: string } }
) {
  try {
    const { videoId } = params;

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
