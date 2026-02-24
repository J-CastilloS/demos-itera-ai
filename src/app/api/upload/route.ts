import { NextRequest, NextResponse } from 'next/server';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const LAMBDA_URL = process.env.NEXT_PUBLIC_LAMBDA_URL;
const s3 = new S3Client({ 
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
  }
});

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const videoId = Date.now().toString();
    const s3Key = `videos/${videoId}/${file.name}`;
    const bucketName = 'demo-rekognition-intexus';

    // Upload directly to S3
    const bytes = await file.arrayBuffer();
    await s3.send(new PutObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
      Body: Buffer.from(bytes),
      ContentType: file.type
    }));

    // Call Lambda to start processing
    if (LAMBDA_URL) {
      const response = await fetch(`${LAMBDA_URL}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoId,
          s3Key,
          filename: file.name
        })
      });

      if (!response.ok) {
        throw new Error('Failed to start processing');
      }

      const data = await response.json();
      return NextResponse.json({ videoId, ...data });
    }

    return NextResponse.json({ 
      videoId,
      message: 'Lambda URL not configured'
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
