import React, { useState, useCallback } from 'react';
import ApiServiceServerless, { ProcessedInvoice } from '../services/api-serverless';

export const ServerlessInvoiceProcessor: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ProcessedInvoice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (selectedFile: File) => {
    const validTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'];
    
    if (!validTypes.includes(selectedFile.type)) {
      setError('Formato no soportado. Use PDF, PNG, JPG, GIF o WEBP');
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('Archivo muy grande. Máximo 10MB');
      return;
    }

    setFile(selectedFile);
    setError(null);
    setResult(null);
  };

  const processInvoice = async () => {
    if (!file) return;

    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const response = await ApiServiceServerless.processInvoice(file);
      setResult(response);
    } catch (err: any) {
      setError(err.message || 'Error al procesar la factura');
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Procesador de Facturas IA
          </h1>
          <p className="text-gray-600">
            Extracción inteligente con AWS Textract y Bedrock
          </p>
        </div>

        {/* Upload Area */}
        {!result && (
          <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
            <div
              className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                dragActive
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                type="file"
                id="file-upload"
                className="hidden"
                accept=".pdf,.png,.jpg,.jpeg,.gif,.webp"
                onChange={handleChange}
              />
              
              {!file ? (
                <>
                  <svg
                    className="mx-auto h-12 w-12 text-gray-400"
                    stroke="currentColor"
                    fill="none"
                    viewBox="0 0 48 48"
                  >
                    <path
                      d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <p className="mt-4 text-lg text-gray-600">
                    Arrastra tu factura aquí o{' '}
                    <label
                      htmlFor="file-upload"
                      className="text-blue-600 hover:text-blue-700 cursor-pointer font-medium"
                    >
                      selecciona un archivo
                    </label>
                  </p>
                  <p className="mt-2 text-sm text-gray-500">
                    PDF, PNG, JPG, GIF, WEBP (máx. 10MB)
                  </p>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-center space-x-2">
                    <svg
                      className="h-8 w-8 text-green-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span className="text-lg font-medium text-gray-700">
                      {file.name}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                  <div className="flex space-x-4 justify-center">
                    <button
                      onClick={processInvoice}
                      disabled={processing}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                      {processing ? (
                        <span className="flex items-center">
                          <svg
                            className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            />
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            />
                          </svg>
                          Procesando...
                        </span>
                      ) : (
                        'Procesar Factura'
                      )}
                    </button>
                    <button
                      onClick={reset}
                      disabled={processing}
                      className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 transition-colors font-medium"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">
                Resultado de Extracción
              </h2>
              <button
                onClick={reset}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Procesar Otra
              </button>
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">Archivo</p>
                <p className="font-medium">{result.filename}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Método</p>
                <p className="font-medium capitalize">{result.extractionMethod}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Confianza</p>
                <p className="font-medium">{result.confidence}%</p>
              </div>
            </div>

            {/* Invoice Data */}
            <div className="space-y-6">
              {/* Vendor */}
              <div>
                <h3 className="text-lg font-semibold text-gray-700 mb-3">Proveedor</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Nombre</p>
                    <p className="font-medium">{result.data.vendor.name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">NIF/CIF</p>
                    <p className="font-medium">{result.data.vendor.taxId || 'N/A'}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-600">Dirección</p>
                    <p className="font-medium">{result.data.vendor.address || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Customer */}
              {result.data.customer.name && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-700 mb-3">Cliente</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Nombre</p>
                      <p className="font-medium">{result.data.customer.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">NIF/CIF</p>
                      <p className="font-medium">{result.data.customer.taxId || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Invoice Details */}
              <div>
                <h3 className="text-lg font-semibold text-gray-700 mb-3">Detalles</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Número</p>
                    <p className="font-medium">{result.data.invoiceDetails.invoiceNumber || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Fecha</p>
                    <p className="font-medium">{result.data.invoiceDetails.invoiceDate || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Moneda</p>
                    <p className="font-medium">{result.data.invoiceDetails.currency}</p>
                  </div>
                </div>
              </div>

              {/* Line Items */}
              {result.data.lineItems.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-700 mb-3">Conceptos</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                            Descripción
                          </th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">
                            Cantidad
                          </th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">
                            Precio Unit.
                          </th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">
                            Total
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {result.data.lineItems.map((item, idx) => (
                          <tr key={idx}>
                            <td className="px-4 py-2 text-sm">{item.description}</td>
                            <td className="px-4 py-2 text-sm text-right">{item.quantity}</td>
                            <td className="px-4 py-2 text-sm text-right">
                              {item.unitPrice.toFixed(2)}
                            </td>
                            <td className="px-4 py-2 text-sm text-right font-medium">
                              {item.totalPrice.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Financials */}
              <div>
                <h3 className="text-lg font-semibold text-gray-700 mb-3">Totales</h3>
                <div className="space-y-2 max-w-md ml-auto">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium">
                      {result.data.financials.subtotal.toFixed(2)} {result.data.invoiceDetails.currency}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Impuestos:</span>
                    <span className="font-medium">
                      {result.data.financials.taxAmount.toFixed(2)} {result.data.invoiceDetails.currency}
                    </span>
                  </div>
                  {result.data.financials.discountAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Descuento:</span>
                      <span className="font-medium text-green-600">
                        -{result.data.financials.discountAmount.toFixed(2)} {result.data.invoiceDetails.currency}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t-2 border-gray-300">
                    <span className="text-lg font-semibold">Total:</span>
                    <span className="text-lg font-bold text-blue-600">
                      {result.data.financials.totalAmount.toFixed(2)} {result.data.invoiceDetails.currency}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ServerlessInvoiceProcessor;
