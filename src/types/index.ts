// Re-export all types
export * from './api';
export * from './hooks';

// Video related types
export enum VideoStatus {
  UPLOADING = 'uploading',
  UPLOADED = 'uploaded',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface VideoCreate {
  filename: string;
  file_size: number;
}

export interface Video {
  id: string;
  filename: string;
  file_size: number;
  duration?: number;
  upload_timestamp: string;
  status: VideoStatus;
  s3_key?: string;
}

export interface VideoResponse {
  id: string;
  filename: string;
  file_size: number;
  duration?: number;
  upload_timestamp: string;
  status: VideoStatus;
}

// Detection related types
export enum JobStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface BoundingBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DetectedObject {
  name: string;
  confidence: number;
  timestamp: number;
  bounding_box: BoundingBox;
  categories: string[];
}

export interface DetectionJob {
  id: string;
  video_id: string;
  rekognition_job_id?: string;
  status: JobStatus;
  created_at: string;
  completed_at?: string;
  error_message?: string;
  detected_objects: DetectedObject[];
}

export interface DetectionJobResponse {
  id: string;
  video_id: string;
  status: JobStatus;
  created_at: string;
  completed_at?: string;
  error_message?: string;
  objects_count: number;
}

// Statistics related types
export interface ObjectStatistics {
  object_name: string;
  total_appearances: number;
  total_duration: number;
  percentage_of_video: number;
  average_confidence: number;
  first_appearance: number;
  last_appearance: number;
}

export interface VideoStatistics {
  video_id: string;
  video_duration: number;
  total_objects_detected: number;
  unique_objects_count: number;
  objects: ObjectStatistics[];
}

export interface TimelinePoint {
  timestamp: number;
  objects_present: string[];
}

export interface ObjectTimeline {
  object_name: string;
  appearances: TimelinePoint[];
}

// Component prop types
export interface VideoUploadProps {
  onUploadComplete: (videoId: string) => void;
  onUploadProgress: (progress: number) => void;
  onUploadError?: (error: string) => void;
}

export interface ResultsDashboardProps {
  videoId: string;
  detectionResults: DetectedObject[];
  statistics?: VideoStatistics;
}

export interface TimelineProps {
  objects: DetectedObject[];
  videoDuration: number;
  onTimeClick: (timestamp: number) => void;
  selectedObject?: string;
}

export interface ObjectListProps {
  objects: DetectedObject[];
  onObjectSelect: (objectName: string) => void;
  selectedObject?: string;
}

export interface StatisticsChartProps {
  statistics: ObjectStatistics[];
  chartType: 'bar' | 'pie' | 'line';
}

// API response types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: Record<string, any>;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

// Form types
export interface VideoUploadFormData {
  file: File;
}

export interface FilterOptions {
  minConfidence?: number;
  objectTypes?: string[];
  timeRange?: {
    start: number;
    end: number;
  };
}

// Chart data types for Recharts
export interface ChartDataPoint {
  name: string;
  value: number;
  percentage?: number;
  color?: string;
}

export interface TimelineDataPoint {
  timestamp: number;
  objects: string[];
  count: number;
}

// Utility types
export type SortOrder = 'asc' | 'desc';
export type SortField = 'name' | 'confidence' | 'duration' | 'appearances';

export interface SortOptions {
  field: SortField;
  order: SortOrder;
}