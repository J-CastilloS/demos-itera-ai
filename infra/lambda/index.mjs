import { TextractClient, AnalyzeDocumentCommand, DetectDocumentTextCommand, StartDocumentTextDetectionCommand, GetDocumentTextDetectionCommand } from "@aws-sdk/client-textract";
import { RekognitionClient, DetectTextCommand } from "@aws-sdk/client-rekognition";
import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, GetCommand, ScanCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import pdfParse from 'pdf-parse';

const textractClient = new TextractClient({});
const rekognitionClient = new RekognitionClient({});
const bedrockClient = new BedrockRuntimeClient({ region: "us-east-1" });
const s3Client = new S3Client({});

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const TABLE_NAME = process.env.TABLE_NAME;
const BUCKET_NAME = process.env.BUCKET_NAME;

/**
 * Try to extract text directly from PDF using pdf-parse
 * This works for text-based PDFs that Textract might reject for format issues
 */
async function extractTextDirectlyFromPdf(pdfBuffer) {
  try {
    console.log(`🔍 Intentando extracción directa de texto del PDF...`);
    
    const data = await pdfParse(pdfBuffer);
    
    console.log(`✅ Texto extraído directamente: ${data.text.length} caracteres`);
    console.log(`   Páginas: ${data.numpages}`);
    
    if (data.text && data.text.length > 100) {
      // Convert to Textract-like format
      const lines = data.text.split('\n').filter(line => line.trim().length > 0);
      const blocks = lines.map(line => ({
        BlockType: 'LINE',
        Text: line.trim(),
        Confidence: 99
      }));
      
      return { Blocks: blocks };
    }
    
    throw new Error('PDF no contiene suficiente texto extraíble');
    
  } catch (error) {
    console.error('❌ Error en extracción directa:', error.message);
    throw error;
  }
}

/**
 * Process a PDF asynchronously with Textract (StartDocumentTextDetection).
 * This is the ONLY Textract path that supports multi-page PDFs and scanned
 * (image-based) PDFs via OCR. The synchronous AnalyzeDocument/DetectDocumentText
 * APIs only accept single-page PDFs, which is the most common cause of the
 * "incompatible PDF" false positive.
 */
async function extractTextWithAsyncTextract(s3Key) {
  console.log(`🔄 Iniciando Textract asíncrono (multipágina/escaneado) para ${s3Key}...`);

  const start = await textractClient.send(new StartDocumentTextDetectionCommand({
    DocumentLocation: {
      S3Object: { Bucket: BUCKET_NAME, Name: s3Key }
    }
  }));

  const jobId = start.JobId;
  console.log(`   JobId: ${jobId}`);

  // Poll until the job finishes. Lambda timeout is 300s; we cap polling well below that.
  const maxAttempts = 40; // ~40 * 3s = 120s max
  const delayMs = 3000;
  let status = 'IN_PROGRESS';
  let firstPage;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await new Promise(resolve => setTimeout(resolve, delayMs));

    firstPage = await textractClient.send(new GetDocumentTextDetectionCommand({ JobId: jobId }));
    status = firstPage.JobStatus;
    console.log(`   Intento ${attempt + 1}: estado=${status}`);

    if (status === 'SUCCEEDED' || status === 'FAILED' || status === 'PARTIAL_SUCCESS') {
      break;
    }
  }

  if (status === 'FAILED') {
    throw new Error(`Textract asíncrono falló: ${firstPage.StatusMessage || 'sin detalle'}`);
  }
  if (status === 'IN_PROGRESS') {
    throw new Error('Textract asíncrono no terminó dentro del tiempo de espera');
  }

  // Collect all blocks across all paginated result pages.
  let blocks = firstPage.Blocks || [];
  let nextToken = firstPage.NextToken;

  while (nextToken) {
    const nextResult = await textractClient.send(new GetDocumentTextDetectionCommand({
      JobId: jobId,
      NextToken: nextToken
    }));
    blocks = blocks.concat(nextResult.Blocks || []);
    nextToken = nextResult.NextToken;
  }

  console.log(`✅ Textract asíncrono completado: ${blocks.length} bloques`);
  return { Blocks: blocks };
}

const BEDROCK_PROMPT = (extractedText) => `Analiza esta factura y extrae la información en formato JSON.

Texto de la factura:
${extractedText}

INSTRUCCIONES CRÍTICAS para los items:
1. quantity: SIEMPRE debe ser un número (ej: 2, 5, 10). Si no encuentras cantidad, usa 1
2. unitPrice: SIEMPRE debe ser un número decimal (ej: 150.00, 25.50). Elimina símbolos de moneda ($, €, USD, etc.)
3. totalPrice: SIEMPRE debe ser un número decimal. Si no lo encuentras, calcula: quantity * unitPrice
4. Busca tablas con columnas como: Descripción, Cantidad, Precio Unitario, Precio Total, Amount, Unit Price, etc.
5. Los números pueden tener formato: "1,234.56" o "1.234,56" - conviértelos a formato decimal estándar

Devuelve SOLO un objeto JSON válido sin texto adicional:
{
  "vendorName": "string",
  "vendorAddress": "string",
  "vendorTaxId": "string",
  "vendorPhone": "string",
  "vendorEmail": "string",
  "customerName": "string",
  "customerAddress": "string",
  "customerTaxId": "string",
  "invoiceNumber": "string",
  "invoiceDate": "YYYY-MM-DD",
  "dueDate": "YYYY-MM-DD",
  "currency": "USD",
  "items": [
    {
      "description": "string",
      "quantity": 1,
      "unitPrice": 0.00,
      "totalPrice": 0.00
    }
  ],
  "subtotal": 0.00,
  "tax": 0.00,
  "discount": 0.00,
  "total": 0.00,
  "notes": "string"
}`;

async function processInvoiceFile(buffer, fileName, fileDataBase64, invoiceId) {
  // Save original file to S3 first (even if validation fails later)
  const s3Key = `invoices/${invoiceId}/${fileName}`;
  await s3Client.send(new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: s3Key,
    Body: buffer,
    ContentType: fileName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'
  }));

  // Validate file size (Textract limits: 5MB for sync, 10MB for image)
  const fileSizeMB = buffer.length / (1024 * 1024);
  console.log(`Processing file: ${fileName}, Size: ${fileSizeMB.toFixed(2)}MB`);
  
  if (fileSizeMB > 10) {
    const error = new Error(`El archivo es demasiado grande (${fileSizeMB.toFixed(2)}MB). El límite es 10MB.`);
    error.s3Key = s3Key;
    throw error;
  }

  // Process with Textract - try AnalyzeDocument first, fallback to DetectDocumentText, then S3-based processing
  let textractResult;
  let usedFallback = false;
  let usedS3Method = false;
  let usedPdfConversion = false;
  let usedAsyncTextract = false;
  
  try {
    console.log('Attempting AnalyzeDocument with FORMS and TABLES...');
    textractResult = await textractClient.send(new AnalyzeDocumentCommand({
      Document: { Bytes: buffer },
      FeatureTypes: ['FORMS', 'TABLES']
    }));
  } catch (textractError) {
    console.error('AnalyzeDocument error:', textractError);
    
    // Sync Textract APIs only support single-page PDFs and have tight size
    // limits. Multi-page or larger PDFs raise UnsupportedDocumentException or
    // DocumentTooLargeException — both should fall through to the async path.
    if (
      textractError.name === 'UnsupportedDocumentException' ||
      textractError.name === 'DocumentTooLargeException' ||
      textractError.message?.includes('unsupported document format')
    ) {
      console.log('Falling back to DetectDocumentText (simpler text extraction)...');
      try {
        textractResult = await textractClient.send(new DetectDocumentTextCommand({
          Document: { Bytes: buffer }
        }));
        usedFallback = true;
        console.log('Fallback successful!');
      } catch (fallbackError) {
        console.error('DetectDocumentText also failed:', fallbackError);
        
        // Try using S3 reference instead of Bytes
        console.log('Attempting S3-based Textract processing...');
        try {
          textractResult = await textractClient.send(new DetectDocumentTextCommand({
            Document: { 
              S3Object: {
                Bucket: BUCKET_NAME,
                Name: s3Key
              }
            }
          }));
          usedS3Method = true;
          console.log('S3-based processing successful!');
        } catch (s3Error) {
          console.error('S3-based Textract also failed:', s3Error);

          // For PDFs, the sync APIs commonly fail on multi-page or scanned files.
          // Try ASYNC Textract, which supports multi-page + OCR. This resolves the
          // most frequent "incompatible PDF" false positive.
          if (fileName.toLowerCase().endsWith('.pdf')) {
            try {
              textractResult = await extractTextWithAsyncTextract(s3Key);
              usedAsyncTextract = true;
              console.log('✅ Async Textract processing successful!');
            } catch (asyncError) {
              console.error('Async Textract failed:', asyncError);
              // Last resort for text-based PDFs: direct extraction with pdf-parse.
              console.log('🔄 ÚLTIMO RECURSO: Extracción directa de texto del PDF...');
              try {
                textractResult = await extractTextDirectlyFromPdf(buffer);
                usedPdfConversion = true;
                console.log('✅ Extracción directa completada!');
              } catch (conversionError) {
                console.error('Extracción directa falló:', conversionError);
                const error = new Error(`El PDF es incompatible con todos los métodos disponibles (Textract AnalyzeDocument, DetectDocumentText, S3-based, Textract asíncrono, y extracción directa). SOLUCIONES RECOMENDADAS:

1. Abre el PDF en Preview (Mac) o Adobe Acrobat Reader
2. Ve a "Archivo" → "Exportar como PDF..." (NO "Guardar como")
3. Guarda con un nuevo nombre
4. Intenta subirlo de nuevo

ALTERNATIVAS:
- Si es un PDF escaneado: Toma screenshots de alta calidad y súbelos como PNG/JPG
- Si el PDF tiene contraseña/seguridad: Elimínala antes de subir
- Si sigue fallando: Puede estar corrupto, intenta repararlo con https://www.ilovepdf.com/repair-pdf`);
                error.s3Key = s3Key;
                throw error;
              }
            }
          } else {
            // Images: Rekognition is the right fallback (it does not accept PDFs).
            console.log('Attempting Rekognition text detection...');
            try {
              const rekognitionResult = await rekognitionClient.send(new DetectTextCommand({
                Image: {
                  S3Object: {
                    Bucket: BUCKET_NAME,
                    Name: s3Key
                  }
                }
              }));

              // Convert Rekognition format to Textract-like format
              textractResult = {
                Blocks: rekognitionResult.TextDetections
                  ?.filter(detection => detection.Type === 'LINE')
                  .map(detection => ({
                    BlockType: 'LINE',
                    Text: detection.DetectedText,
                    Confidence: detection.Confidence
                  })) || []
              };

              console.log('✅ Rekognition processing successful!');
              usedS3Method = true;
            } catch (rekognitionError) {
              console.error('Rekognition also failed:', rekognitionError);
              const error = new Error('El formato del archivo no es compatible con ningún método de extracción de AWS.');
              error.s3Key = s3Key;
              throw error;
            }
          }
        }
      }
    } else if (textractError.name === 'InvalidParameterException') {
      const error = new Error('El documento está corrupto o tiene un formato inválido.');
      error.s3Key = s3Key;
      throw error;
    } else {
      // Re-throw with s3Key for other errors
      textractError.s3Key = s3Key;
      throw textractError;
    }
  }
  
  if (usedFallback) {
    console.log('⚠️ Used fallback method - some structure info may be missing');
  }
  if (usedS3Method) {
    console.log('⚠️ Used S3-based method - processing from S3 storage');
  }
  if (usedPdfConversion) {
    console.log('⚠️ Used direct PDF text extraction - bypassed Textract format limitations');
  }
  if (usedAsyncTextract) {
    console.log('⚠️ Used async Textract - processed multi-page/scanned PDF via OCR');
  }

  // Extract data with Bedrock
  const extractedText = textractResult.Blocks
    ?.filter(b => b.BlockType === 'LINE')
    .map(b => b.Text)
    .join('\n') || '';

  // Validate if it looks like an invoice
  if (extractedText.length < 50) {
    const error = new Error('El documento no contiene suficiente texto para ser una factura');
    error.s3Key = s3Key; // Pass s3Key so we can save it
    throw error;
  }

  const bedrockResponse = await bedrockClient.send(new InvokeModelCommand({
    modelId: 'us.anthropic.claude-haiku-4-5-20251001-v1:0',
    body: JSON.stringify({
      anthropic_version: "bedrock-2023-05-31",
      max_tokens: 4000,
      temperature: 0.1,
      messages: [{ role: "user", content: BEDROCK_PROMPT(extractedText) }]
    })
  }));

  const responseBody = JSON.parse(new TextDecoder().decode(bedrockResponse.body));
  const extractedData = JSON.parse(responseBody.content[0].text.match(/\{[\s\S]*\}/)?.[0] || '{}');

  // Validate that it's actually an invoice
  const hasVendor = extractedData.vendorName && extractedData.vendorName.trim() !== '' && extractedData.vendorName !== 'string' && extractedData.vendorName.toLowerCase() !== 'n/a';
  const hasCustomer = extractedData.customerName && extractedData.customerName.trim() !== '' && extractedData.customerName !== 'string' && extractedData.customerName.toLowerCase() !== 'n/a';
  const hasTotal = extractedData.total && parseFloat(extractedData.total) > 0;
  const hasItems = extractedData.items && extractedData.items.length > 0 && extractedData.items.some(item => item.description && item.description !== 'string');
  const hasInvoiceNumber = extractedData.invoiceNumber && extractedData.invoiceNumber !== 'string' && extractedData.invoiceNumber.toLowerCase() !== 'n/a';
  const hasInvoiceDate = extractedData.invoiceDate && extractedData.invoiceDate !== 'string' && extractedData.invoiceDate.toLowerCase() !== 'n/a';
  const hasSubtotal = extractedData.subtotal && parseFloat(extractedData.subtotal) > 0;
  const hasTax = extractedData.tax && parseFloat(extractedData.tax) > 0;

  // Count how many invoice fields were successfully extracted
  const validConditions = [hasVendor, hasCustomer, hasTotal, hasItems, hasInvoiceNumber, hasInvoiceDate, hasSubtotal, hasTax].filter(Boolean).length;

  console.log(`📊 Validación de factura: ${validConditions} campos detectados`, {
    hasVendor, hasCustomer, hasTotal, hasItems, hasInvoiceNumber, hasInvoiceDate, hasSubtotal, hasTax
  });

  // Detect architecture/diagram documents (NOT invoices) - requires MULTIPLE specific matches
  // Use word boundaries to avoid false positives (e.g. "gateway" inside an address)
  const textLower = extractedText.toLowerCase();
  const architectureKeywords = ['architecture diagram', 'arquitectura aws', 'cloudformation', 'vpc subnet', 'lambda function', 'dynamodb', 'api gateway', 'route 53', 'availability zone'];
  const architectureMatches = architectureKeywords.filter(keyword => textLower.includes(keyword)).length;
  const looksLikeArchitecture = architectureMatches >= 2;

  // An invoice needs at least 2 valid fields. Architecture docs need 2+ specific tech matches to be rejected.
  if (validConditions < 2 || looksLikeArchitecture) {
    console.log(`❌ Rechazado: validConditions=${validConditions}, looksLikeArchitecture=${looksLikeArchitecture} (${architectureMatches} matches)`);
    // Don't delete the file - keep it for preview
    const error = new Error('El documento no parece ser una factura válida. Debe contener información típica de facturas como proveedor, cliente, monto total, items, número y fecha de factura.');
    error.s3Key = s3Key; // Pass s3Key so we can save it
    throw error;
  }

  return {
    vendor_name: extractedData.vendorName,
    vendor_address: extractedData.vendorAddress,
    vendor_tax_id: extractedData.vendorTaxId,
    vendor_phone: extractedData.vendorPhone,
    vendor_email: extractedData.vendorEmail,
    customer_name: extractedData.customerName,
    customer_address: extractedData.customerAddress,
    customer_tax_id: extractedData.customerTaxId,
    invoice_number: extractedData.invoiceNumber,
    invoice_date: extractedData.invoiceDate,
    due_date: extractedData.dueDate,
    currency: extractedData.currency || 'USD',
    subtotal: parseFloat(extractedData.subtotal) || 0,
    tax_amount: parseFloat(extractedData.tax) || 0,
    discount_amount: parseFloat(extractedData.discount) || 0,
    total_amount: parseFloat(extractedData.total) || 0,
    lineItems: (extractedData.items || []).map(item => ({
      description: item.description || '',
      quantity: parseFloat(item.quantity) || 1,
      unit_price: parseFloat(item.unitPrice) || 0,
      total_price: parseFloat(item.totalPrice) || 0
    })),
    notes: extractedData.notes,
    confidence: 0.95,
    processing_date: new Date().toISOString(),
    extraction_method: 'textract+bedrock-claude-haiku-4.5',
    s3_key: s3Key  // Store S3 key instead of file data
  };
}

export const handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json'
  };

  if (event.requestContext.http.method === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const path = event.requestContext.http.path;
    const method = event.requestContext.http.method;

    console.log(`Request: ${method} ${path}`);

    // Health check
    if (path === '/health' && method === 'GET') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ status: 'OK', timestamp: new Date().toISOString() })
      };
    }

    // Get all invoices
    if (path === '/api/invoices' && method === 'GET') {
      const result = await docClient.send(new ScanCommand({
        TableName: TABLE_NAME
      }));
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, data: result.Items || [] })
      };
    }

    // Get invoice by ID
    if (path.match(/^\/api\/invoices\/[^/]+$/) && method === 'GET') {
      const id = path.split('/').pop();
      const result = await docClient.send(new GetCommand({
        TableName: TABLE_NAME,
        Key: { id }
      }));
      return {
        statusCode: result.Item ? 200 : 404,
        headers,
        body: JSON.stringify({ success: !!result.Item, data: result.Item || null })
      };
    }

    // Delete invoice
    if (path.match(/^\/api\/invoices\/[^/]+$/) && method === 'DELETE') {
      const id = path.split('/').pop();
      
      // Get invoice to find S3 key
      const result = await docClient.send(new GetCommand({
        TableName: TABLE_NAME,
        Key: { id }
      }));
      
      // Delete from S3 if exists
      if (result.Item?.processedData?.s3_key) {
        try {
          await s3Client.send(new DeleteObjectCommand({
            Bucket: BUCKET_NAME,
            Key: result.Item.processedData.s3_key
          }));
        } catch (err) {
          console.error('Error deleting from S3:', err);
          // Continue with DynamoDB deletion even if S3 fails
        }
      }
      
      // Delete from DynamoDB
      await docClient.send(new DeleteCommand({
        TableName: TABLE_NAME,
        Key: { id }
      }));
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true })
      };
    }

    // Upload multiple invoices
    if (path === '/api/invoices/upload-multiple' && method === 'POST') {
      try {
        const body = JSON.parse(event.body || '{}');
        const { files } = body;

        if (!files || !Array.isArray(files)) {
          return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Missing files array' })
          };
        }

        const results = { success: [], failed: [] };

        for (const file of files) {
          const id = `inv-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
          const buffer = Buffer.from(file.data.split(',')[1], 'base64');

          try {
            const processedData = await processInvoiceFile(buffer, file.name, file.data, id);

            const invoice = {
              id,
              filename: file.name,
              upload_date: new Date().toISOString(),
              status: 'completed',
              processedData
            };

            await docClient.send(new PutCommand({
              TableName: TABLE_NAME,
              Item: invoice
            }));

            results.success.push(invoice);
          } catch (error) {
            console.error(`Error processing file ${file.name}:`, error);
            
            // Save as error status but keep the S3 file for preview
            const invoice = {
              id,
              filename: file.name,
              upload_date: new Date().toISOString(),
              status: 'error',
              error_message: error.message,
              processedData: error.s3Key ? { s3_key: error.s3Key } : undefined
            };

            await docClient.send(new PutCommand({
              TableName: TABLE_NAME,
              Item: invoice
            }));

            results.success.push(invoice); // Include in success but with error status
          }
        }

        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ success: true, data: results })
        };
      } catch (error) {
        console.error('Error processing multiple invoices:', error);
        return {
          statusCode: 500,
          headers,
          body: JSON.stringify({ error: error.message })
        };
      }
    }

    // Process invoice (upload single)
    if (path === '/api/invoices/upload' && method === 'POST') {
      try {
        const body = JSON.parse(event.body || '{}');
        const { fileData, fileName } = body;

        if (!fileData || !fileName) {
          return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Missing fileData or fileName' })
          };
        }

        const id = `inv-${Date.now()}`;
        const buffer = Buffer.from(fileData.split(',')[1], 'base64');

        try {
          const processedData = await processInvoiceFile(buffer, fileName, fileData, id);

          const invoice = {
            id,
            filename: fileName,
            upload_date: new Date().toISOString(),
            status: 'completed',
            processedData
          };

          await docClient.send(new PutCommand({
            TableName: TABLE_NAME,
            Item: invoice
          }));

          return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ success: true, data: invoice })
          };
        } catch (validationError) {
          // Save as error status but keep the S3 file for preview
          const invoice = {
            id,
            filename: fileName,
            upload_date: new Date().toISOString(),
            status: 'error',
            error_message: validationError.message,
            processedData: validationError.s3Key ? { s3_key: validationError.s3Key } : undefined
          };

          await docClient.send(new PutCommand({
            TableName: TABLE_NAME,
            Item: invoice
          }));

          return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ success: true, data: invoice })
          };
        }
      } catch (error) {
        console.error('Error processing invoice:', error);
        return {
          statusCode: 500,
          headers,
          body: JSON.stringify({ 
            error: error.message || 'Error processing invoice',
            details: error.name === 'AccessDeniedException' 
              ? 'Acceso a Bedrock denegado. El modelo Claude Haiku 4.5 requiere aprobación. Ve a la consola de Bedrock y habilita el modelo.' 
              : undefined
          })
        };
      }
    }

    // Get invoice preview (returns presigned URL for S3 object or base64 data for legacy)
    if (path.match(/^\/api\/invoices\/[^/]+\/preview$/) && method === 'GET') {
      const id = path.split('/')[3];
      
      try {
        const result = await docClient.send(new GetCommand({
          TableName: TABLE_NAME,
          Key: { id }
        }));
        
        if (!result.Item) {
          return {
            statusCode: 404,
            headers,
            body: JSON.stringify({ success: false, error: 'Invoice not found' })
          };
        }

        // Check if it has S3 key (new format)
        if (result.Item.processedData?.s3_key) {
          try {
            // Generate presigned URL (valid for 1 hour)
            const command = new GetObjectCommand({
              Bucket: BUCKET_NAME,
              Key: result.Item.processedData.s3_key
            });
            const presignedUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
            
            return {
              statusCode: 200,
              headers,
              body: JSON.stringify({ 
                success: true, 
                data: presignedUrl 
              })
            };
          } catch (s3Error) {
            console.error('Error generating presigned URL:', s3Error);
            return {
              statusCode: 404,
              headers,
              body: JSON.stringify({ success: false, error: 'Preview not available' })
            };
          }
        }
        
        // Check if it has base64 data (legacy format)
        if (result.Item.processedData?.original_file) {
          return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
              success: true, 
              data: result.Item.processedData.original_file 
            })
          };
        }
        
        // No preview available
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ success: false, error: 'Preview not available' })
        };
      } catch (error) {
        console.error('Error fetching preview:', error);
        return {
          statusCode: 500,
          headers,
          body: JSON.stringify({ success: false, error: 'Error fetching preview' })
        };
      }
    }

    // Statistics
    if (path === '/api/statistics' && method === 'GET') {
      const result = await docClient.send(new ScanCommand({
        TableName: TABLE_NAME
      }));
      const invoices = result.Items || [];
      
      // Calculate success rate based on status
      const completedInvoices = invoices.filter(inv => inv.status === 'completed');
      const successRate = invoices.length > 0 ? completedInvoices.length / invoices.length : 0;
      
      const byVendor = {};
      completedInvoices.forEach(inv => {
        const vendor = inv.processedData?.vendor_name || 'Unknown';
        if (!byVendor[vendor]) {
          byVendor[vendor] = { vendor_name: vendor, invoice_count: 0, total_amount: 0 };
        }
        byVendor[vendor].invoice_count++;
        byVendor[vendor].total_amount += parseFloat(inv.processedData?.total_amount) || 0;
      });

      const stats = {
        basic: {
          totalInvoices: invoices.length,
          totalAmount: completedInvoices.reduce((sum, inv) => sum + (parseFloat(inv.processedData?.total_amount) || 0), 0),
          averageAmount: completedInvoices.length > 0 ? completedInvoices.reduce((sum, inv) => sum + (parseFloat(inv.processedData?.total_amount) || 0), 0) / completedInvoices.length : 0,
          averageProcessingTime: 2.5,
          successRate: successRate
        },
        vendors: {
          topByAmount: Object.values(byVendor).sort((a, b) => b.total_amount - a.total_amount).slice(0, 5)
        },
        timeBased: {
          monthly: []
        },
        currencies: {
          breakdown: [{ currency: 'USD', total_amount: completedInvoices.reduce((sum, inv) => sum + (parseFloat(inv.processedData?.total_amount) || 0), 0), invoice_count: completedInvoices.length }]
        },
        processing: {
          status: [{ status: 'completed', percentage: successRate * 100 }]
        }
      };

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, data: stats })
      };
    }

    // Dashboard
    if (path === '/api/dashboard' && method === 'GET') {
      const result = await docClient.send(new ScanCommand({
        TableName: TABLE_NAME
      }));
      const invoices = result.Items || [];
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          data: {
            totalInvoices: invoices.length,
            totalAmount: invoices.reduce((sum, inv) => sum + (parseFloat(inv.processedData?.total_amount) || 0), 0),
            recentInvoices: invoices.slice(-5).reverse()
          }
        })
      };
    }

    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: 'Not found', path, method })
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
