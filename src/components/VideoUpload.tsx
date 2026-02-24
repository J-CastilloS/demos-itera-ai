'use client';

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, AlertCircle, CheckCircle, X } from 'lucide-react';
import { VideoUploadProps } from '@/types';

interface UploadStatus {
  file: File;
  progress: number;
  status: 'uploading' | 'success' | 'error';
  message?: string;
  videoId?: string;
}

const VideoUpload: React.FC<VideoUploadProps> = ({
  onUploadComplete,
  onUploadProgress,
  onUploadError,
}) => {
  const [uploads, setUploads] = useState<Map<string, UploadStatus>>(new Map());
  const [error, setError] = useState<string | null>(null);

  const validateFile = (file: File): string | null => {
    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/quicktime', 'video/x-msvideo'];
    const maxSize = 100 * 1024 * 1024; // 100MB

    if (!allowedTypes.includes(file.type)) {
      return 'File format not supported. Please upload MP4, AVI, or MOV files.';
    }

    if (file.size > maxSize) {
      return 'File size exceeds 100MB limit.';
    }

    if (file.size === 0) {
      return 'File appears to be empty.';
    }

    return null;
  };

  const uploadFile = async (file: File) => {
    const fileId = `${file.name}-${Date.now()}`;
    
    setUploads(prev => new Map(prev).set(fileId, {
      file,
      progress: 0,
      status: 'uploading'
    }));

    try {
      const formData = new FormData();
      formData.append('file', file);

      const xhr = new XMLHttpRequest();

      // Track upload progress
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          setUploads(prev => {
            const updated = new Map(prev);
            const current = updated.get(fileId);
            if (current) {
              updated.set(fileId, { ...current, progress });
            }
            return updated;
          });
          onUploadProgress(progress);
        }
      });

      // Handle response
      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          const response = JSON.parse(xhr.responseText);
          setUploads(prev => {
            const updated = new Map(prev);
            updated.set(fileId, {
              file,
              progress: 100,
              status: 'success',
              message: 'Subido exitosamente',
              videoId: response.videoId
            });
            return updated;
          });
          onUploadComplete(response.videoId);
          
          // Remove from list after 3 seconds
          setTimeout(() => {
            setUploads(prev => {
              const updated = new Map(prev);
              updated.delete(fileId);
              return updated;
            });
          }, 3000);
        } else {
          const errorResponse = JSON.parse(xhr.responseText);
          const errorMessage = errorResponse.error || errorResponse.detail || 'Upload failed';
          setUploads(prev => {
            const updated = new Map(prev);
            updated.set(fileId, {
              file,
              progress: 0,
              status: 'error',
              message: errorMessage
            });
            return updated;
          });
          onUploadError?.(errorMessage);
        }
      });

      // Handle errors
      xhr.addEventListener('error', () => {
        const errorMessage = 'Network error occurred during upload';
        setUploads(prev => {
          const updated = new Map(prev);
          updated.set(fileId, {
            file,
            progress: 0,
            status: 'error',
            message: errorMessage
          });
          return updated;
        });
        onUploadError?.(errorMessage);
      });

      // Send request
      xhr.open('POST', '/api/upload');
      xhr.send(formData);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Upload failed';
      setUploads(prev => {
        const updated = new Map(prev);
        updated.set(fileId, {
          file,
          progress: 0,
          status: 'error',
          message: errorMessage
        });
        return updated;
      });
      onUploadError?.(errorMessage);
    }
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    setError(null);

    // Upload all files simultaneously
    for (const file of acceptedFiles) {
      const validationError = validateFile(file);

      if (validationError) {
        setError(validationError);
        onUploadError?.(validationError);
        continue;
      }

      uploadFile(file);
    }
  }, [onUploadComplete, onUploadProgress, onUploadError]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'video/mp4': ['.mp4'],
      'video/avi': ['.avi'],
      'video/mov': ['.mov'],
      'video/quicktime': ['.mov'],
      'video/x-msvideo': ['.avi'],
    },
    multiple: true,
  });

  const clearMessages = () => {
    setError(null);
  };

  const isUploading = Array.from(uploads.values()).some(u => u.status === 'uploading');
  const uploadArray = Array.from(uploads.values());

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Upload Area */}
      <div
        {...getRootProps()}
        className={`
          relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
          ${isDragActive && !isDragReject ? 'border-primary-500 bg-primary-50' : ''}
          ${isDragReject ? 'border-red-500 bg-red-50' : ''}
          ${!isDragActive && !isDragReject ? 'border-gray-300 hover:border-gray-400' : ''}
          ${isUploading ? 'cursor-not-allowed opacity-50' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        <div className="space-y-4">
          <div className="flex justify-center">
            <Upload className={`w-12 h-12 ${isDragActive ? 'text-primary-500' : 'text-gray-400'}`} />
          </div>
          
          <div>
            <p className="text-lg font-medium text-gray-900">
              {isDragActive ? 'Drop your videos here' : 'Upload videos for analysis'}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Drag and drop or click to select • Multiple files supported • MP4, AVI, MOV • Max 100MB each
            </p>
          </div>
        </div>
      </div>

      {/* Upload Progress */}
      {uploadArray.length > 0 && (
        <div className="mt-4 space-y-2">
          {uploadArray.map((upload, index) => (
            <div 
              key={index}
              className={`p-3 rounded-lg border ${
                upload.status === 'uploading' ? 'bg-blue-50 border-blue-200' :
                upload.status === 'success' ? 'bg-green-50 border-green-200' :
                'bg-red-50 border-red-200'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2 flex-1 min-w-0">
                  {upload.status === 'uploading' && <Upload className="w-4 h-4 text-blue-500 animate-pulse flex-shrink-0" />}
                  {upload.status === 'success' && <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />}
                  {upload.status === 'error' && <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />}
                  <p className="text-sm font-medium truncate">
                    {upload.file.name}
                  </p>
                </div>
                <span className="text-xs text-gray-500 ml-2">
                  {upload.status === 'uploading' && `${upload.progress}%`}
                  {upload.status === 'success' && 'Completado'}
                  {upload.status === 'error' && 'Error'}
                </span>
              </div>
              {upload.status === 'uploading' && (
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${upload.progress}%` }}
                  />
                </div>
              )}
              {upload.message && (
                <p className="text-xs mt-1 text-gray-600">{upload.message}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Error Messages */}
      {error && (
        <div className="mt-4">
          <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button
              onClick={clearMessages}
              className="text-red-500 hover:text-red-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Supported Formats Info */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-sm font-medium text-gray-900 mb-2">Supported Formats</h3>
        <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
          <div>• MP4 (recommended)</div>
          <div>• AVI</div>
          <div>• MOV</div>
          <div>• Maximum size: 100MB</div>
        </div>
      </div>
    </div>
  );
};

export default VideoUpload;