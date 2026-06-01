import { TextractClient, AnalyzeDocumentCommand } from "@aws-sdk/client-textract";
import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, GetCommand, ScanCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const textractClient = new TextractClient({});
const bedrockClient = new BedrockRuntimeClient({ region: "us-east-1" });
const s3Client = new S3Client({});

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const TABLE_NAME = process.env.TABLE_NAME;
const BUCKET_NAME = process.env.BUCKET_NAME;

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

  // Process with Textract
  const textractResult = await textractClient.send(new AnalyzeDocumentCommand({
    Document: { Bytes: buffer },
    FeatureTypes: ['FORMS', 'TABLES']
  }));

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
  
  // Check for keywords that indicate it's NOT an invoice (diagrams, architecture, etc.)
  const textLower = extractedText.toLowerCase();
  const nonInvoiceKeywords = ['architecture', 'arquitectura', 'diagram', 'diagrama', 'aws', 'lambda', 'dynamodb', 's3', 'textract', 'bedrock', 'cloudformation', 'vpc', 'subnet', 'route', 'gateway'];
  const hasNonInvoiceKeywords = nonInvoiceKeywords.some(keyword => textLower.includes(keyword));
  
  // At least 3 of the invoice conditions must be true AND no architecture keywords
  const validConditions = [hasVendor, hasCustomer, hasTotal, hasItems, hasInvoiceNumber, hasInvoiceDate].filter(Boolean).length;
  
  if (validConditions < 3 || hasNonInvoiceKeywords) {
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
