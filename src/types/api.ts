import { 
  Video, 
  VideoCreate, 
  VideoResponse, 
  DetectionJob, 
  DetectionJobResponse, 
  VideoStatistics, 
  ObjectTimeline 
} from './index';

// API endpoint types
export interface VideoUploadRequest {
  file: File;
}

export interface VideoUploadResponse {
  video: VideoResponse;
  upload_url?: string;
}

export interface StartDetectionRequest {
  video_id: string;
}

export interface StartDetectionResponse {
  job: DetectionJobResponse;
}

export interface GetDetectionResultsResponse {
  job: DetectionJob;
}

export interface GetVideoStatisticsResponse {
  statistics: VideoStatistics;
}

export interface GetObjectTimelineResponse {
  timeline: ObjectTimeline;
}

// API client configuration
export interface ApiClientConfig {
  baseURL: string;
  timeout?: number;
  headers?: Record<string, string>;
}

// Request/Response wrappers
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface ErrorResponse {
  error: {
    message: string;
    code: string;
    details?: Record<string, any>;
  };
}

// HTTP methods
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

// API endpoints enum
export enum ApiEndpoints {
  UPLOAD_VIDEO = '/api/videos/upload',
  GET_VIDEO = '/api/videos/{video_id}',
  GET_VIDEO_STATUS = '/api/videos/{video_id}/status',
  GET_VIDEO_RESULTS = '/api/videos/{video_id}/results',
  DELETE_VIDEO = '/api/videos/{video_id}',
  START_DETECTION = '/api/detection/start/{video_id}',
  GET_DETECTION_STATUS = '/api/detection/{job_id}/status',
  GET_DETECTION_RESULTS = '/api/detection/{job_id}/results',
  GET_VIDEO_STATISTICS = '/api/videos/{video_id}/statistics',
  GET_OBJECT_TIMELINE = '/api/videos/{video_id}/objects/{object_name}/timeline',
}