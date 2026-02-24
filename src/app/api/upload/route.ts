import { NextRequest, NextResponse } from 'next/server';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const LAMBDA_URL = process.env.NEXT_PUBLIC_LAMBDA_URL;

function getS3Client() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION || 'us-east-1';

  if (!accessKeyId || !secretAccessKey) {
    throw new Error('AWS credentials not configured');
  }

  return new S3Client({ 
    region,
    credentials: {
      accessKeyId,
      secretAccessKey
    }
  });
}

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

    const videoId = Date.now().toString();
    const s3Key = `videos/${videoId}/${file.name}`;
    const bucketName = 'demo-rekognition-intexus';

    // Upload directly to S3
    const s3 = getS3Client();
    const bytes = await file.arrayBuffer();
    await s3.send(new PutObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
      Body: Buffer.from(bytes),
      ContentType: file.type
    }));

    // Call Lambda to start processing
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
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to start processing');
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
