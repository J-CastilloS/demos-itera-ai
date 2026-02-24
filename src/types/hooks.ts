import { VideoResponse, DetectionJob, VideoStatistics, ApiError } from './index';

// Hook return types
export interface UseVideoUploadReturn {
  uploadVideo: (file: File) => Promise<VideoResponse>;
  isUploading: boolean;
  uploadProgress: number;
  error: string | null;
  reset: () => void;
}

export interface UseVideoStatusReturn {
  video: VideoResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export interface UseDetectionJobReturn {
  job: DetectionJob | null;
  isLoading: boolean;
  error: string | null;
  startDetection: (videoId: string) => Promise<void>;
  refetch: () => void;
}

export interface UseVideoStatisticsReturn {
  statistics: VideoStatistics | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

// Polling hook types
export interface UsePollingOptions {
  interval: number;
  enabled: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: ApiError) => void;
}

export interface UsePollingReturn<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  start: () => void;
  stop: () => void;
  isPolling: boolean;
}

// Form hook types
export interface UseFormReturn<T> {
  values: T;
  errors: Record<keyof T, string>;
  isValid: boolean;
  isSubmitting: boolean;
  handleChange: (field: keyof T, value: any) => void;
  handleSubmit: (onSubmit: (values: T) => Promise<void>) => Promise<void>;
  reset: () => void;
  setFieldError: (field: keyof T, error: string) => void;
}

// Local storage hook types
export interface UseLocalStorageReturn<T> {
  value: T;
  setValue: (value: T) => void;
  removeValue: () => void;
}

// Debounce hook types
export interface UseDebounceReturn<T> {
  debouncedValue: T;
  isDebouncing: boolean;
}