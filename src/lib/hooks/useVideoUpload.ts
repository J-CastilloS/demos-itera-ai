'use client';

import { useState, useCallback } from 'react';
import { UseVideoUploadReturn } from '@/types/hooks';
import { VideoResponse } from '@/types';

export const useVideoUpload = (): UseVideoUploadReturn => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const uploadVideo = useCallback(async (file: File): Promise<VideoResponse> => {
    setIsUploading(true);
    setError(null);
    setUploadProgress(0);

    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', file);

      const xhr = new XMLHttpRequest();

      // Track upload progress
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(progress);
        }
      });

      // Handle response
      xhr.addEventListener('load', () => {
        setIsUploading(false);
        
        if (xhr.status === 200) {
          try {
            const response: VideoResponse = JSON.parse(xhr.responseText);
            resolve(response);
          } catch (parseError) {
            const errorMessage = 'Invalid response from server';
            setError(errorMessage);
            reject(new Error(errorMessage));
          }
        } else {
          try {
            const errorResponse = JSON.parse(xhr.responseText);
            const errorMessage = errorResponse.detail || `Upload failed with status ${xhr.status}`;
            setError(errorMessage);
            reject(new Error(errorMessage));
          } catch (parseError) {
            const errorMessage = `Upload failed with status ${xhr.status}`;
            setError(errorMessage);
            reject(new Error(errorMessage));
          }
        }
      });

      // Handle errors
      xhr.addEventListener('error', () => {
        setIsUploading(false);
        const errorMessage = 'Network error occurred during upload';
        setError(errorMessage);
        reject(new Error(errorMessage));
      });

      // Handle timeout
      xhr.addEventListener('timeout', () => {
        setIsUploading(false);
        const errorMessage = 'Upload timed out';
        setError(errorMessage);
        reject(new Error(errorMessage));
      });

      // Configure and send request
      xhr.open('POST', '/api/videos/upload');
      xhr.timeout = 300000; // 5 minutes timeout
      xhr.send(formData);
    });
  }, []);

  const reset = useCallback(() => {
    setIsUploading(false);
    setUploadProgress(0);
    setError(null);
  }, []);

  return {
    uploadVideo,
    isUploading,
    uploadProgress,
    error,
    reset,
  };
};