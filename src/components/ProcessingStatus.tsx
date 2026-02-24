'use client';

import React, { useState, useEffect } from 'react';
import { AlertCircle, Loader2, Eye, Play } from 'lucide-react';
import { VideoResponse, JobStatus } from '@/types';
import ResultsDashboard from './ResultsDashboard';
import VideoPreview from './VideoPreview';
import LoadingSpinner from './LoadingSpinner';
import ProgressIndicator, { ProgressStep } from './ProgressIndicator';

interface ProcessingStatusProps {
  videoId: string;
}

interface VideoResults {
  video: VideoResponse;
  detection_job: {
    id: string | null;
    status: JobStatus | null;
    created_at: string | null;
    completed_at: string | null;
    error_message: string | null;
    objects_count: number;
    rekognition_job_id: string | null;
    processingTime?: number;
  } | null;
  detected_objects: any[];
}

const ProcessingStatus: React.FC<ProcessingStatusProps> = ({
  videoId,
}) => {
  const [results, setResults] = useState<VideoResults | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFullResults, setShowFullResults] = useState(false);
  const [activeResultsTab, setActiveResultsTab] = useState<'preview' | 'dashboard'>('preview');
  const [autoUpdateCount, setAutoUpdateCount] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date()); // NECESARIO para actualizar el timer
  const [timerTick, setTimerTick] = useState(0); // Force re-render every second

  const fetchResults = async (forceUpdate = false) => {
    try {
      const response = await fetch(`/api/status/${videoId}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Video not found. It may have been deleted or the upload failed.');
        } else if (response.status >= 500) {
          throw new Error('Server error. Please try again in a few moments.');
        } else {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
      }
      
      const data = await response.json();
      
      const videoResults: VideoResults = {
        video: data.video,
        detection_job: data.job ? {
          id: videoId,
          status: (data.job.status === 'SUCCEEDED' ? JobStatus.COMPLETED : 
                  data.job.status === 'IN_PROGRESS' ? JobStatus.IN_PROGRESS :
                  data.job.status === 'FAILED' ? JobStatus.FAILED :
                  data.job.status === 'UNKNOWN' ? JobStatus.PENDING :
                  JobStatus.PENDING),
          created_at: data.job.createdAt,
          completed_at: data.job.completedAt,
          error_message: data.video.error || data.job.error || null,
          objects_count: data.job.detectedObjects?.length || 0,
          rekognition_job_id: null,
          processingTime: data.job.processingTime
        } : null,
        detected_objects: data.job?.detectedObjects || []
      };
      
      setResults(videoResults);
      setError(null);
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch results';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const shouldContinuePolling = () => {
    if (!results?.detection_job) return true; // Keep polling if no job info yet
    const status = results.detection_job.status;
    return status === 'in_progress' || status === 'pending';
  };

  const getElapsedTime = () => {
    if (!results?.detection_job?.created_at) {
      return null;
    }
    
    const createdAt = new Date(results.detection_job.created_at);
    const now = new Date();
    const elapsedSeconds = Math.max(0, Math.floor((now.getTime() - createdAt.getTime()) / 1000));
    
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    
    return {
      formatted: `${minutes}:${seconds.toString().padStart(2, '0')}`,
      totalSeconds: elapsedSeconds
    };
  };

  useEffect(() => {
    fetchResults();
    
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date());
      setTimerTick(prev => prev + 1);
    }, 1000);
    
    const pollInterval = setInterval(async () => {
      if (shouldContinuePolling()) {
        if (results?.detection_job?.created_at) {
          const createdAt = new Date(results.detection_job.created_at);
          const now = new Date();
          const elapsedSeconds = (now.getTime() - createdAt.getTime()) / 1000;
          
          if (elapsedSeconds > 30 && autoUpdateCount < 10) {
            await fetchResults(true);
          } else {
            await fetchResults(false);
          }
        } else {
          await fetchResults(false);
        }
      } else {
        clearInterval(pollInterval);
      }
    }, 2000);

    return () => {
      clearInterval(pollInterval);
      clearInterval(timeInterval);
    };
  }, [videoId, results?.detection_job?.status, autoUpdateCount]);

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <LoadingSpinner 
          size="md" 
          text="Loading video status..." 
          variant="inline"
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-red-700 font-medium">Error loading video status</p>
            <p className="text-red-600 text-sm mt-1">{error}</p>
            <div className="mt-4">
              <button
                onClick={() => {
                  setError(null);
                  setIsLoading(true);
                  fetchResults();
                }}
                className="px-4 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!results) {
    return null;
  }

  const { video, detection_job, detected_objects } = results;
  const elapsedTime = getElapsedTime();

  return (
    <div className="space-y-6">
      {/* Video Information */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Video Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Filename</p>
            <p className="font-medium">{video.filename}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">File Size</p>
            <p className="font-medium">{(video.file_size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Duration</p>
            <p className="font-medium">
              {video.duration ? `${video.duration} segundos` : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Status</p>
            <p className="font-medium capitalize">
              {video.status === 'failed' ? 'Falló' : 
               video.status === 'completed' ? 'Completado' : 
               video.status === 'processing' ? 'Procesando' : 
               video.status === 'uploaded' ? 'Subido' : video.status}
            </p>
          </div>
        </div>
      </div>

      {/* Processing Status */}
      <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">Processing Status</h3>
        
        {detection_job?.status === 'pending' && (
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
            <div className="flex items-center">
              <Loader2 className="w-5 h-5 text-yellow-500 animate-spin mr-3" />
              <div className="flex-1">
                <h4 className="text-yellow-800 font-semibold">Iniciando Análisis</h4>
                <p className="text-yellow-600 text-sm mt-1">
                  Preparando el video para análisis con AWS Rekognition...
                </p>
              </div>
            </div>
          </div>
        )}

        {detection_job?.status === 'in_progress' && (
          <div className="bg-blue-50 border-l-4 border-blue-400 p-4">
            <div className="flex items-center">
              <Loader2 className="w-5 h-5 text-blue-500 animate-spin mr-3" />
              <div className="flex-1">
                <h4 className="text-blue-800 font-semibold">Analizando Video con AWS Rekognition</h4>
                <p className="text-blue-600 text-sm mt-1">
                  El análisis está en progreso. El sistema se actualiza automáticamente.
                </p>
                
                {elapsedTime && (
                  <div className="bg-blue-100 p-3 rounded mt-3">
                    <div className="text-center">
                      <div className="text-xs text-blue-600 mb-1">⏱️ TIEMPO TRANSCURRIDO</div>
                      <div className="text-blue-900 font-mono text-2xl font-bold">
                        {elapsedTime.formatted}
                      </div>
                    </div>
                    
                    <div className="bg-blue-50 border border-blue-200 p-2 rounded mt-2">
                      <span className="text-blue-800 text-sm">
                        ℹ️ AWS Rekognition procesa videos en la nube. Videos típicos tardan 1-3 minutos dependiendo de la duración y complejidad.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {detection_job?.status === 'completed' && (
          <div className="bg-green-50 border-l-4 border-green-400 p-4">
            <div className="flex items-center">
              <div className="w-5 h-5 bg-green-500 rounded-full mr-3 flex items-center justify-center">
                <span className="text-white text-xs">✓</span>
              </div>
              <div className="flex-1">
                <h4 className="text-green-800 font-semibold">¡Análisis Completado!</h4>
                {detected_objects.length > 0 ? (
                  <p className="text-green-600 text-sm mt-1">
                    Se detectaron {detected_objects.length} objetos en el video.
                  </p>
                ) : (
                  <div>
                    <p className="text-yellow-700 text-sm mt-1">
                      No se detectaron objetos relevantes en el video.
                    </p>
                    <p className="text-yellow-600 text-xs mt-2">
                      💡 Esto puede ocurrir si el video no contiene objetos físicos reconocibles 
                      (laptop, teléfono, documentos, etc.) o si el filtro es muy estricto.
                    </p>
                  </div>
                )}
                {detection_job?.processingTime && (
                  <p className="text-green-600 text-sm">
                    ⚡ Tiempo de procesamiento: {Math.floor(detection_job.processingTime / 60)}m {detection_job.processingTime % 60}s
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
        
        {detection_job?.error_message && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-red-500 mr-3 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h4 className="text-red-800 font-semibold">Error de Procesamiento</h4>
                <p className="text-red-600 text-sm mt-1">{detection_job.error_message}</p>
                {detection_job.error_message.includes('codec') && (
                  <div className="mt-3 bg-red-100 p-3 rounded">
                    <p className="text-red-800 text-sm font-medium">💡 Solución:</p>
                    <p className="text-red-700 text-sm mt-1">
                      AWS Rekognition solo acepta videos con codec H.264. 
                      Tu video tiene un codec diferente. Convierte el video usando:
                    </p>
                    <code className="block mt-2 bg-red-900 text-red-100 p-2 rounded text-xs">
                      ffmpeg -i video.mp4 -c:v libx264 -c:a aac video_h264.mp4
                    </code>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results Preview */}
      {detection_job?.status === 'completed' && detected_objects.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Detection Results</h3>
            <div className="flex items-center space-x-2">
              {/* Tab Buttons */}
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setActiveResultsTab('preview')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    activeResultsTab === 'preview'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Play className="w-4 h-4 inline mr-1" />
                  Video Preview
                </button>
                <button
                  onClick={() => setActiveResultsTab('dashboard')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    activeResultsTab === 'dashboard'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Eye className="w-4 h-4 inline mr-1" />
                  Data Analysis
                </button>
              </div>
              
              {/* Toggle Full Results */}
              <button 
                onClick={() => setShowFullResults(!showFullResults)}
                className="flex items-center space-x-2 text-primary-600 hover:text-primary-700"
              >
                <Eye className="w-4 h-4" />
                <span>{showFullResults ? 'Hide Full Analysis' : 'View Full Analysis'}</span>
              </button>
            </div>
          </div>
          
          {!showFullResults ? (
            <>
              {/* Tab Content */}
              {activeResultsTab === 'preview' ? (
                <div className="space-y-4">
                  <VideoPreview
                    videoId={videoId}
                    detectedObjects={detected_objects}
                    videoDuration={results.video.duration}
                    className="w-full max-w-4xl mx-auto"
                  />
                  <div className="text-center text-sm text-gray-600">
                    <p>
                      {detected_objects.length} objetos detectados en total • 
                      Solo se muestran objetos específicos (filtrados automáticamente) • 
                      Usa los controles para navegar por el video
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {detected_objects.slice(0, 8).map((obj, index) => (
                      <div key={index} className="text-center p-3 bg-gray-50 rounded-lg">
                        <p className="font-medium text-sm">{obj.name}</p>
                        <p className="text-xs text-gray-500">
                          {(obj.confidence * 100).toFixed(1)}% confidence
                        </p>
                        <p className="text-xs text-gray-400">
                          at {obj.timestamp.toFixed(1)}s
                        </p>
                      </div>
                    ))}
                  </div>
                  
                  {detected_objects.length > 8 && (
                    <p className="text-center text-gray-500 text-sm mt-4">
                      +{detected_objects.length - 8} more objects detected
                    </p>
                  )}
                </>
              )}
            </>
          ) : (
            <ResultsDashboard 
              detectedObjects={detected_objects}
              videoDuration={results.video.duration}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default ProcessingStatus;