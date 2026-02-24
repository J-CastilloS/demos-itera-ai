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

        const bedrockPrompt = `Analiza esta factura y extrae la información en formato JSON:
${extractedText}

Devuelve SOLO un objeto JSON con: vendorName, vendorAddress, invoiceNumber, invoiceDate, dueDate, currency, subtotal, tax, total, items (array con description, quantity, unitPrice, totalPrice)`;

        const bedrockResponse = await bedrockClient.send(new InvokeModelCommand({
          modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
          body: JSON.stringify({
            anthropic_version: "bedrock-2023-05-31",
            max_tokens: 2000,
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
          invoice_number: extractedData.invoiceNumber,
          invoice_date: extractedData.invoiceDate,
          due_date: extractedData.dueDate,
          currency: extractedData.currency,
          subtotal: extractedData.subtotal,
          tax_amount: extractedData.tax,
          total_amount: extractedData.total,
          lineItems: extractedData.items || [],
          confidence: 0.9,
          processing_date: new Date().toISOString(),
          extraction_method: 'textract+bedrock'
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
              ? 'Bedrock model access not enabled. Please enable Claude 3 Haiku in AWS Bedrock console.' 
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
