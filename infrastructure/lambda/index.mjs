import { TextractClient, AnalyzeDocumentCommand } from "@aws-sdk/client-textract";
import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";

const textractClient = new TextractClient({});
const bedrockClient = new BedrockRuntimeClient({ region: "us-east-1" });

// In-memory storage (solo para demo)
const invoicesStore = new Map();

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
      const invoices = Array.from(invoicesStore.values());
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, data: invoices })
      };
    }

    // Get invoice by ID
    if (path.match(/^\/api\/invoices\/[^/]+$/) && method === 'GET') {
      const id = path.split('/').pop();
      const invoice = invoicesStore.get(id);
      return {
        statusCode: invoice ? 200 : 404,
        headers,
        body: JSON.stringify({ success: !!invoice, data: invoice || null })
      };
    }

    // Delete invoice
    if (path.match(/^\/api\/invoices\/[^/]+$/) && method === 'DELETE') {
      const id = path.split('/').pop();
      invoicesStore.delete(id);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true })
      };
    }

    // Process invoice (upload)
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

        const bedrockPrompt = `Analiza esta factura en detalle y extrae toda la información relevante en formato JSON.

Texto extraído de la factura:
${extractedText}

Proporciona un análisis completo incluyendo:
- Información del proveedor (nombre, dirección, NIF/CIF, teléfono, email)
- Información del cliente (nombre, dirección, NIF/CIF)
- Detalles de la factura (número, fecha de emisión, fecha de vencimiento, moneda)
- Items/productos con descripción detallada, cantidad, precio unitario y total
- Cálculos financieros (subtotal, impuestos, descuentos, total)
- Cualquier nota o condiciones especiales

Devuelve SOLO un objeto JSON válido con esta estructura:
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
      "quantity": number,
      "unitPrice": number,
      "totalPrice": number
    }
  ],
  "subtotal": number,
  "tax": number,
  "discount": number,
  "total": number,
  "notes": "string"
}`;

        const bedrockResponse = await bedrockClient.send(new InvokeModelCommand({
          modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
          body: JSON.stringify({
            anthropic_version: "bedrock-2023-05-31",
            max_tokens: 4000,
            temperature: 0.1,
            messages: [{ role: "user", content: bedrockPrompt }]
          })
        }));

        const responseBody = JSON.parse(new TextDecoder().decode(bedrockResponse.body));
        const extractedData = JSON.parse(responseBody.content[0].text.match(/\{[\s\S]*\}/)?.[0] || '{}');

      // Save to in-memory store
      const invoice = {
        id,
        filename: fileName,
        upload_date: new Date().toISOString(),
        status: 'completed',
        processedData: {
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
          subtotal: extractedData.subtotal || 0,
          tax_amount: extractedData.tax || 0,
          discount_amount: extractedData.discount || 0,
          total_amount: extractedData.total || 0,
          lineItems: extractedData.items || [],
          notes: extractedData.notes,
          confidence: 0.95,
          processing_date: new Date().toISOString(),
          extraction_method: 'textract+bedrock-claude3-sonnet'
        }
      };

      invoicesStore.set(id, invoice);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, data: invoice })
      };
      } catch (error) {
        console.error('Error processing invoice:', error);
        return {
          statusCode: 500,
          headers,
          body: JSON.stringify({ 
            error: error.message || 'Error processing invoice',
            details: error.name === 'AccessDeniedException' 
              ? 'Acceso a Bedrock denegado. El modelo Claude 3.5 Sonnet requiere aprobación la primera vez que se usa. Intenta invocar el modelo desde la consola de Bedrock primero.' 
              : undefined
          })
        };
      }
    }

    // Statistics
    if (path === '/api/statistics' && method === 'GET') {
      const invoices = Array.from(invoicesStore.values());
      
      const byVendor = {};
      invoices.forEach(inv => {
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
          totalAmount: invoices.reduce((sum, inv) => sum + (parseFloat(inv.processedData?.total_amount) || 0), 0),
          averageAmount: invoices.length > 0 ? invoices.reduce((sum, inv) => sum + (parseFloat(inv.processedData?.total_amount) || 0), 0) / invoices.length : 0,
          averageProcessingTime: 2.5
        },
        vendors: {
          topByAmount: Object.values(byVendor).sort((a, b) => b.total_amount - a.total_amount).slice(0, 5)
        },
        timeBased: {
          monthly: []
        },
        currencies: {
          breakdown: [{ currency: 'USD', total_amount: invoices.reduce((sum, inv) => sum + (parseFloat(inv.processedData?.total_amount) || 0), 0), invoice_count: invoices.length }]
        },
        processing: {
          status: [{ status: 'completed', percentage: 100 }]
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
      const invoices = Array.from(invoicesStore.values());
      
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
