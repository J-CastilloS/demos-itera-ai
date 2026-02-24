'use client';

import { useState } from 'react';
import VideoUpload from '@/components/VideoUpload';
import VideoList from '@/components/VideoList';
import ProcessingStatus from '@/components/ProcessingStatus';
import ErrorBoundary from '@/components/ErrorBoundary';
import ConfigDebug from '@/components/ConfigDebug';
import { ToastContainer, useToast } from '@/components/Toast';

export default function HomePage() {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [refreshList, setRefreshList] = useState(0);
  const { toasts, removeToast, success, error } = useToast();

  const handleUploadComplete = (videoId: string) => {
    setRefreshList(prev => prev + 1);
    success('Video Subido', 'El video se subió correctamente y está siendo procesado.');
  };

  const handleUploadProgress = (progress: number) => {
    setUploadProgress(progress);
  };

  const handleUploadError = (errorMessage: string) => {
    error('Error de Carga', errorMessage, {
      action: {
        label: 'Reintentar',
        onClick: () => {
          setUploadProgress(0);
        }
      }
    });
  };

  const handleVideoSelect = (videoId: string) => {
    window.location.href = `/video/${videoId}`;
  };

  const handleProcessVideo = async (videoId: string) => {
    try {
      const response = await fetch(`/api/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId })
      });

      if (response.ok) {
        setRefreshList(prev => prev + 1);
        success('Procesando', 'El video se está procesando.');
        window.location.href = `/video/${videoId}`;
      } else {
        error('Error de Procesamiento', 'No se pudo iniciar el procesamiento del video.');
      }
    } catch (err) {
      error('Error', 'Error al procesar el video.');
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este video?')) return;
    
    try {
      const response = await fetch(`/api/videos/${videoId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setRefreshList(prev => prev + 1);
        success('Video Eliminado', 'El video se eliminó correctamente.');
      } else {
        error('Error al Eliminar', 'No se pudo eliminar el video.');
      }
    } catch (err) {
      error('Error', 'Error al eliminar el video.');
    }
  };

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        console.error('Application error:', error, errorInfo);
      }}
    >
      <div className="space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Detección de Objetos en Video
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Sube un video y utiliza AWS Rekognition para detectar objetos, analizar patrones de uso, 
            y visualizar cuándo aparecen a lo largo del contenido.
          </p>
        </div>
        
        <div className="bg-white rounded-lg shadow-md p-8">
          <ErrorBoundary fallback={
            <div className="text-center py-8">
              <p className="text-red-600">Error loading upload component. Please refresh the page.</p>
            </div>
          }>
            <VideoUpload
              onUploadComplete={handleUploadComplete}
              onUploadProgress={handleUploadProgress}
              onUploadError={handleUploadError}
            />
          </ErrorBoundary>
        </div>

        <div key={refreshList}>
          <ErrorBoundary fallback={
            <div className="bg-red-50 border border-red-200 rounded-lg p-6">
              <p className="text-red-700">Error loading video list.</p>
            </div>
          }>
            <VideoList 
              onVideoSelect={handleVideoSelect}
              onProcessVideo={handleProcessVideo}
              onDeleteVideo={handleDeleteVideo}
            />
          </ErrorBoundary>
        </div>
        
        <ToastContainer toasts={toasts} onClose={removeToast} />
        <ConfigDebug />
      </div>
    </ErrorBoundary>
  );
}