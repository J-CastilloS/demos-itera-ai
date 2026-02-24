const { 
  RekognitionClient, 
  StartLabelDetectionCommand, 
  GetLabelDetectionCommand 
} = require('@aws-sdk/client-rekognition');
const { 
  S3Client, 
  PutObjectCommand, 
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const rekognition = new RekognitionClient({ region: 'us-east-1' });
const s3 = new S3Client({ region: 'us-east-1' });
const BUCKET_NAME = process.env.BUCKET_NAME || 'demo-rekognition-intexus';

async function getVideoMetadata(videoId) {
  try {
    const response = await s3.send(new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: `metadata/${videoId}.json`
    }));
    const data = await response.Body.transformToString();
    return JSON.parse(data);
  } catch (error) {
    return null;
  }
}

async function saveVideoMetadata(videoId, metadata) {
  await s3.send(new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: `metadata/${videoId}.json`,
    Body: JSON.stringify(metadata),
    ContentType: 'application/json'
  }));
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE',
    'Content-Type': 'application/json'
  };

  if (event.requestContext.http.method === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  const path = event.requestContext.http.path;
  const method = event.requestContext.http.method;

  try {
    if (path === '/upload' && method === 'POST') {
      const body = JSON.parse(event.body);
      const { videoId, filename, contentType, fileData } = body;

      if (!videoId || !filename || !fileData) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: 'Missing required fields' })
        };
      }

      const s3Key = `videos/${videoId}/${filename}`;
      
      // Upload file to S3
      const buffer = Buffer.from(fileData, 'base64');
      await s3.send(new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: s3Key,
        Body: buffer,
        ContentType: contentType || 'video/mp4'
      }));

      // Start Rekognition processing with optimizations
      const rekogResponse = await rekognition.send(new StartLabelDetectionCommand({
        Video: {
          S3Object: {
            Bucket: BUCKET_NAME,
            Name: s3Key
          }
        },
        MinConfidence: 50, // Reducido de 70 a 50 para procesamiento más rápido
        Features: ['GENERAL_LABELS']
      }));

      const metadata = {
        id: videoId,
        filename,
        s3Key,
        status: 'processing',
        uploadedAt: new Date().toISOString(),
        processingStartedAt: new Date().toISOString(),
        jobId: rekogResponse.JobId,
        jobStatus: 'IN_PROGRESS',
        file_size: buffer.length
      };

      await saveVideoMetadata(videoId, metadata);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ videoId, jobId: rekogResponse.JobId })
      };
    }

    if (path === '/process' && method === 'POST') {
      const body = JSON.parse(event.body);
      let { videoId, s3Key, filename } = body;

      // Si solo viene videoId, obtener metadata existente
      if (videoId && !s3Key) {
        const existingMetadata = await getVideoMetadata(videoId);
        if (existingMetadata) {
          s3Key = existingMetadata.s3Key;
          filename = existingMetadata.filename;
        } else {
          return {
            statusCode: 404,
            headers,
            body: JSON.stringify({ error: 'Video not found' })
          };
        }
      }

      const rekogResponse = await rekognition.send(new StartLabelDetectionCommand({
        Video: {
          S3Object: {
            Bucket: BUCKET_NAME,
            Name: s3Key
          }
        },
        MinConfidence: 50, // Consistente con /upload
        Features: ['GENERAL_LABELS']
      }));

      const metadata = {
        id: videoId,
        filename,
        s3Key,
        status: 'processing',
        uploadedAt: new Date().toISOString(),
        processingStartedAt: new Date().toISOString(),
        jobId: rekogResponse.JobId,
        jobStatus: 'IN_PROGRESS'
      };

      await saveVideoMetadata(videoId, metadata);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ videoId, jobId: rekogResponse.JobId })
      };
    }

    if (path.startsWith('/status/') && method === 'GET') {
      const videoId = path.split('/')[2];
      const metadata = await getVideoMetadata(videoId);

      if (!metadata) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Video not found' })
        };
      }

      // Obtener metadatos del video de S3 si no existen
      if (!metadata.file_size || !metadata.duration) {
        try {
          const headResponse = await s3.send(new GetObjectCommand({
            Bucket: BUCKET_NAME,
            Key: metadata.s3Key
          }));
          
          metadata.file_size = headResponse.ContentLength || 0;
          // La duración real requeriría procesar el video, por ahora estimamos
          metadata.duration = Math.round((metadata.file_size / 1024 / 1024) * 10); // Estimación básica
          await saveVideoMetadata(videoId, metadata);
        } catch (error) {
          console.error('Error getting video metadata:', error);
        }
      }

      if (metadata.jobStatus === 'IN_PROGRESS' || metadata.jobStatus === 'FAILED') {
        try {
          const rekogResponse = await rekognition.send(new GetLabelDetectionCommand({
            JobId: metadata.jobId
          }));

          metadata.jobStatus = rekogResponse.JobStatus;

          if (rekogResponse.JobStatus === 'SUCCEEDED') {
            metadata.status = 'completed';
            const labels = rekogResponse.Labels || [];
            metadata.detectedObjects = processLabels(labels);
            metadata.completedAt = new Date().toISOString();
            
            // Calcular tiempo de procesamiento
            const startTime = new Date(metadata.processingStartedAt || metadata.uploadedAt);
            const endTime = new Date(metadata.completedAt);
            metadata.processingTime = Math.round((endTime - startTime) / 1000);
            
          } else if (rekogResponse.JobStatus === 'FAILED') {
            metadata.status = 'failed';
            metadata.error = rekogResponse.StatusMessage || 'Rekognition processing failed';
          }

          await saveVideoMetadata(videoId, metadata);
        } catch (error) {
          console.error('Error checking Rekognition:', error);
        }
      }

      const videoUrl = await getSignedUrl(s3, new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: metadata.s3Key
      }), { expiresIn: 3600 });

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          video: { 
            ...metadata, 
            url: videoUrl,
            file_size: metadata.file_size || 0,
            duration: metadata.duration || 0
          },
          job: {
            status: metadata.jobStatus,
            detectedObjects: metadata.detectedObjects || [],
            createdAt: metadata.uploadedAt,
            completedAt: metadata.completedAt,
            processingTime: metadata.processingTime
          }
        })
      };
    }

    if (path === '/videos' && method === 'GET') {
      const listResponse = await s3.send(new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: 'videos/'
      }));

      const videosByFilename = new Map();
      const videoIds = new Set();
      
      (listResponse.Contents || []).forEach(obj => {
        const match = obj.Key.match(/^videos\/(\d+)\//);
        if (match) videoIds.add(match[1]);
      });

      for (const videoId of videoIds) {
        let metadata = await getVideoMetadata(videoId);
        
        if (!metadata) {
          const videoFile = (listResponse.Contents || []).find(obj => 
            obj.Key.startsWith(`videos/${videoId}/`)
          );
          
          if (videoFile) {
            const filename = videoFile.Key.split('/').pop();
            metadata = {
              id: videoId,
              filename: filename,
              s3Key: videoFile.Key,
              status: 'uploaded',
              uploadedAt: videoFile.LastModified.toISOString(),
              jobStatus: 'UNKNOWN'
            };
            await saveVideoMetadata(videoId, metadata);
          }
        }
        
        // Actualizar estado si está en procesamiento
        if (metadata && (metadata.jobStatus === 'IN_PROGRESS' || metadata.jobStatus === 'FAILED')) {
          try {
            const rekogResponse = await rekognition.send(new GetLabelDetectionCommand({
              JobId: metadata.jobId
            }));

            metadata.jobStatus = rekogResponse.JobStatus;

            if (rekogResponse.JobStatus === 'SUCCEEDED') {
              metadata.status = 'completed';
              const labels = rekogResponse.Labels || [];
              metadata.detectedObjects = processLabels(labels);
              metadata.completedAt = new Date().toISOString();
              
              const startTime = new Date(metadata.processingStartedAt || metadata.uploadedAt);
              const endTime = new Date(metadata.completedAt);
              metadata.processingTime = Math.round((endTime - startTime) / 1000);
              
            } else if (rekogResponse.JobStatus === 'FAILED') {
              metadata.status = 'failed';
              metadata.error = rekogResponse.StatusMessage || 'Rekognition processing failed';
            }

            await saveVideoMetadata(videoId, metadata);
          } catch (error) {
            console.error('Error checking Rekognition for video', videoId, error);
          }
        }
        
        // Obtener metadatos del archivo si no existen
        if (metadata && (!metadata.file_size || !metadata.duration)) {
          try {
            const videoFile = (listResponse.Contents || []).find(obj => 
              obj.Key === metadata.s3Key
            );
            
            if (videoFile) {
              metadata.file_size = videoFile.Size || 0;
              metadata.duration = Math.round((metadata.file_size / 1024 / 1024) * 10);
              await saveVideoMetadata(videoId, metadata);
            }
          } catch (error) {
            console.error('Error getting file metadata:', error);
          }
        }
        
        if (metadata) {
          const existing = videosByFilename.get(metadata.filename);
          
          // Mantener el más reciente o el que tenga mejor estado
          if (!existing || 
              metadata.status === 'completed' ||
              (metadata.status === 'processing' && existing.status !== 'completed') ||
              new Date(metadata.uploadedAt) > new Date(existing.upload_timestamp)) {
            videosByFilename.set(metadata.filename, {
              id: metadata.id,
              filename: metadata.filename,
              status: metadata.status,
              upload_timestamp: metadata.uploadedAt,
              file_size: metadata.file_size || 0,
              duration: metadata.duration || 0,
              processing_time: metadata.processingTime || null,
              error: metadata.error || null
            });
          }
        }
      }

      const videoList = Array.from(videosByFilename.values());
      videoList.sort((a, b) => new Date(b.upload_timestamp) - new Date(a.upload_timestamp));

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(videoList)
      };
    }

    if (path.startsWith('/videos/') && method === 'DELETE') {
      const videoId = path.split('/')[2];
      
      const listResponse = await s3.send(new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: `videos/${videoId}/`
      }));

      if (listResponse.Contents) {
        for (const obj of listResponse.Contents) {
          await s3.send(new DeleteObjectCommand({
            Bucket: BUCKET_NAME,
            Key: obj.Key
          }));
        }
      }

      await s3.send(new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: `metadata/${videoId}.json`
      })).catch(() => {});

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ message: 'Video deleted' })
      };
    }

    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: 'Not found' })
    };

  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};

function processLabels(labels) {
  // Filtrar etiquetas obvias y enfocarse en objetos físicos valiosos
  const FILTERED_LABELS = new Set([
    // Personas y partes del cuerpo
    'person', 'adult', 'human', 'people', 'man', 'woman', 'face', 'hand', 'head',
    'male', 'female', 'child', 'baby', 'body', 'finger', 'arm', 'leg', 'foot',
    'boy', 'girl', 'teen', 'teenager', 'senior', 'elder',
    
    // Muebles y espacios genéricos
    'desk', 'table', 'chair', 'furniture', 'room', 'indoor', 'outdoor', 'floor',
    'wall', 'ceiling', 'door', 'window', 'building', 'house', 'office',
    
    // Ropa genérica
    'clothing', 'shirt', 'pants', 'dress', 'shoe', 'footwear', 'apparel',
    
    // Conceptos abstractos
    'text', 'document', 'paper', 'conversation', 'meeting', 'presentation',
    'executive', 'professional', 'business', 'work', 'sitting', 'standing',
    'portrait', 'photography', 'photo', 'image', 'selfie', 'smile', 'happy',
    'formal wear', 'suit', 'tie', 'blazer', 'coat', 'jacket'
  ]);

  // Objetos de alto valor que SÍ queremos detectar
  const HIGH_VALUE_OBJECTS = new Set([
    'laptop', 'computer', 'monitor', 'screen', 'keyboard', 'mouse',
    'phone', 'mobile', 'cellphone', 'smartphone', 'tablet', 'ipad',
    'id', 'identification', 'card', 'credit card', 'license', 'passport',
    'wallet', 'purse', 'bag', 'backpack', 'briefcase',
    'watch', 'jewelry', 'ring', 'necklace', 'bracelet',
    'camera', 'headphones', 'earbuds', 'speaker',
    'key', 'car key', 'remote', 'controller',
    'bottle', 'cup', 'glass', 'mug',
    'book', 'notebook', 'pen', 'pencil',
    'cash', 'money', 'bill', 'coin'
  ]);

  const objects = [];
  
  for (const label of labels) {
    const name = label.Label?.Name;
    const confidence = label.Label?.Confidence / 100;
    const timestamp = label.Timestamp / 1000;

    if (!name) continue;
    
    const nameLower = name.toLowerCase();
    
    // Filtrar objetos no deseados
    if (FILTERED_LABELS.has(nameLower)) continue;
    
    // Requerir mayor confianza para objetos que no son de alto valor
    const minConfidence = HIGH_VALUE_OBJECTS.has(nameLower) ? 0.5 : 0.7;
    if (confidence < minConfidence) continue;

    const instances = label.Label?.Instances || [];
    
    if (instances.length > 0) {
      for (const instance of instances) {
        objects.push({
          name,
          confidence,
          timestamp,
          boundingBox: instance.BoundingBox || {}
        });
      }
    } else {
      objects.push({
        name,
        confidence,
        timestamp,
        boundingBox: { Left: 0, Top: 0, Width: 1, Height: 1 }
      });
    }
  }

  return objects;
}
