export const API_BASE_URL = process.env.NEXT_PUBLIC_LAMBDA_URL || '/api';

export const config = {
  apiBaseUrl: API_BASE_URL,
  maxFileSize: 100 * 1024 * 1024, // 100MB
  allowedFormats: ['mp4', 'avi', 'mov', 'mkv'],
  pollingInterval: 5000,
};
