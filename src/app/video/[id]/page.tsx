'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import ProcessingStatus from '@/components/ProcessingStatus';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function VideoPage() {
  const params = useParams();
  const videoId = params.id as string;

  if (!videoId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Video no encontrado</h1>
          <Link 
            href="/" 
            className="text-blue-600 hover:text-blue-700 underline"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link 
            href="/" 
            className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver al inicio
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">
            Análisis de Video
          </h1>
          <p className="text-gray-600 mt-2">
            Resultados del análisis de detección de objetos
          </p>
        </div>

        {/* Video Processing Status */}
        <ProcessingStatus videoId={videoId} />
      </div>
    </div>
  );
}