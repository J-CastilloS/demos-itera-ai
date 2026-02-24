import { NextRequest, NextResponse } from 'next/server';

const LAMBDA_URL = process.env.NEXT_PUBLIC_LAMBDA_URL;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!LAMBDA_URL) {
      return NextResponse.json({ error: 'Lambda URL not configured' }, { status: 500 });
    }

    // Convert file to base64 to send to Lambda
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');
    
    const videoId = Date.now().toString();

    // Send file to Lambda for upload and processing
    const response = await fetch(`${LAMBDA_URL}/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videoId,
        filename: file.name,
        contentType: file.type,
        fileData: base64
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Upload failed');
    }

    const data = await response.json();
    return NextResponse.json({ videoId, ...data });

  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json({ 
      error: error.message || 'Upload failed' 
    }, { status: 500 });
  }
}
