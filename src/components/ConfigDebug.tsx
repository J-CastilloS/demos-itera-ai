'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle, Info } from 'lucide-react';

const ConfigDebug: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);

  const lambdaUrl = process.env.NEXT_PUBLIC_LAMBDA_URL;
  const hasLambdaUrl = !!lambdaUrl;

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);

    try {
      // Test Lambda directly
      if (lambdaUrl) {
        const lambdaResponse = await fetch(`${lambdaUrl}/videos`);
        const lambdaData = await lambdaResponse.json();
        
        setTestResult({
          success: true,
          lambdaStatus: lambdaResponse.ok ? 'OK' : 'Error',
          lambdaVideos: Array.isArray(lambdaData) ? lambdaData.length : 0,
          lambdaData: lambdaData
        });
      } else {
        setTestResult({
          success: false,
          error: 'NEXT_PUBLIC_LAMBDA_URL no está configurada'
        });
      }
    } catch (error: any) {
      setTestResult({
        success: false,
        error: error.message
      });
    } finally {
      setTesting(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 z-50"
        title="Debug Config"
      >
        <Info className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-xl border border-gray-200 p-4 w-96 max-h-[80vh] overflow-auto z-50">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Debug Config</h3>
        <button
          onClick={() => setIsOpen(false)}
          className="text-gray-400 hover:text-gray-600"
        >
          ✕
        </button>
      </div>

      <div className="space-y-3">
        {/* Lambda URL Check */}
        <div className="flex items-start space-x-2">
          {hasLambdaUrl ? (
            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900">Lambda URL</p>
            {hasLambdaUrl ? (
              <p className="text-xs text-gray-600 break-all">{lambdaUrl}</p>
            ) : (
              <p className="text-xs text-red-600">No configurada</p>
            )}
          </div>
        </div>

        {/* Environment */}
        <div className="flex items-start space-x-2">
          <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">Entorno</p>
            <p className="text-xs text-gray-600">
              {process.env.NODE_ENV || 'development'}
            </p>
          </div>
        </div>

        {/* Test Connection */}
        <div className="pt-3 border-t border-gray-200">
          <button
            onClick={testConnection}
            disabled={testing || !hasLambdaUrl}
            className="w-full px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {testing ? 'Probando...' : 'Probar Conexión'}
          </button>
        </div>

        {/* Test Results */}
        {testResult && (
          <div className={`p-3 rounded-lg text-sm ${
            testResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
          }`}>
            {testResult.success ? (
              <div className="space-y-2">
                <p className="font-medium text-green-900">✓ Conexión exitosa</p>
                <p className="text-xs text-green-700">
                  Lambda Status: {testResult.lambdaStatus}
                </p>
                <p className="text-xs text-green-700">
                  Videos encontrados: {testResult.lambdaVideos}
                </p>
                {testResult.lambdaVideos > 0 && (
                  <div className="mt-2 max-h-40 overflow-auto">
                    <p className="text-xs font-medium text-green-900 mb-1">Videos:</p>
                    <pre className="text-xs text-green-700 whitespace-pre-wrap">
                      {JSON.stringify(testResult.lambdaData, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <p className="font-medium text-red-900">✗ Error de conexión</p>
                <p className="text-xs text-red-700 mt-1">{testResult.error}</p>
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        {!hasLambdaUrl && (
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-xs text-yellow-900 font-medium mb-1">
              Configuración requerida:
            </p>
            <ol className="text-xs text-yellow-800 space-y-1 list-decimal list-inside">
              <li>Ve a Amplify Console</li>
              <li>App settings → Environment variables</li>
              <li>Agrega NEXT_PUBLIC_LAMBDA_URL</li>
              <li>Redeploy la aplicación</li>
            </ol>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConfigDebug;
