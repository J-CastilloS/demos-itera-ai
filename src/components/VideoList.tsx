'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Clock, CheckCircle, AlertCircle, Loader2, Eye, Calendar, HardDrive } from 'lucide-react';
import { VideoResponse } from '@/types';

interface VideoListProps {
  onVideoSelect?: (videoId: string) => void;
  onProcessVideo?: (videoId: string) => void;
  onDeleteVideo?: (videoId: string) => void;
}

interface VideoWithError extends VideoResponse {
  error?: string | null;
}

const VideoList: React.FC<VideoListProps> = ({ onVideoSelect, onProcessVideo, onDeleteVideo }) => {
  const [videos, setVideos] = useState<VideoWithError[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchVideos();
  }, []);

  const fetchVideos = async () => {
    try {
      const response = await fetch(`/api/videos?t=${Date.now()}`);
      if (response.ok) {
        const data = await response.json();
        const sortedVideos = data.sort((a: VideoResponse, b: VideoResponse) => 
          new Date(b.upload_timestamp).getTime() - new Date(a.upload_timestamp).getTime()
        );
        setVideos(sortedVideos);
      } else {
        setError('Error al cargar los videos');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'uploading':
        return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'uploaded':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'uploading':
        return 'Subiendo';
      case 'uploaded':
        return 'Subido';
      case 'processing':
        return 'Procesando';
      case 'completed':
        return 'Completado';
      case 'failed':
        return 'Falló';
      default:
        return 'Desconocido';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'uploading':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'uploaded':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'processing':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'completed':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'failed':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const formatFileSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
          <span className="text-gray-600">Cargando videos...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center">
          <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
        <button
          onClick={fetchVideos}
          className="mt-3 px-4 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="text-center py-8">
          <Eye className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No hay videos
          </h3>
          <p className="text-gray-600">
            Sube tu primer video para comenzar el análisis
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">
          Videos Recientes ({videos.length})
        </h3>
      </div>
      
      <div className="divide-y divide-gray-200">
        {videos.map((video) => (
          <div 
            key={video.id} 
            className="p-6 hover:bg-gray-50 transition-colors cursor-pointer"
            onClick={() => onVideoSelect && onVideoSelect(video.id)}
          >
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-3 mb-2">
                  {getStatusIcon(video.status)}
                  <h4 className="text-sm font-medium text-gray-900 truncate">
                    {video.filename}
                  </h4>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(video.status)}`}>
                    {getStatusText(video.status)}
                  </span>
                </div>
                
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <div className="flex items-center">
                    <HardDrive className="w-4 h-4 mr-1" />
                    {formatFileSize(video.file_size)}
                  </div>
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    {formatDuration(video.duration)}
                  </div>
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    {formatDate(video.upload_timestamp)}
                  </div>
                  {video.error && (
                    <div className="flex items-center text-red-600">
                      <AlertCircle className="w-4 h-4 mr-1" />
                      <span className="text-xs truncate max-w-xs" title={video.error}>
                        {video.error}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex items-center space-x-2 ml-4" onClick={(e) => e.stopPropagation()}>
                {(video.status === 'completed' || video.status === 'failed') && (
                  <button
                    onClick={() => onProcessVideo && onProcessVideo(video.id)}
                    className="inline-flex items-center px-3 py-2 border border-orange-600 text-sm leading-4 font-medium rounded-md text-orange-600 bg-white hover:bg-orange-50"
                  >
                    Reprocesar
                  </button>
                )}
                
                {video.status === 'processing' && (
                  <span className="inline-flex items-center px-3 py-2 text-sm text-blue-600">
                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    Procesando...
                  </span>
                )}
                
                {video.status === 'uploaded' && (
                  <button
                    onClick={() => onProcessVideo && onProcessVideo(video.id)}
                    className="inline-flex items-center px-3 py-2 border border-blue-600 text-sm leading-4 font-medium rounded-md text-blue-600 bg-white hover:bg-blue-50"
                  >
                    Procesar
                  </button>
                )}
                
                <button
                  onClick={() => onDeleteVideo && onDeleteVideo(video.id)}
                  className="inline-flex items-center px-3 py-2 border border-red-600 text-sm leading-4 font-medium rounded-md text-red-600 bg-white hover:bg-red-50"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VideoList;