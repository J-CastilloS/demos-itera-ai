export const API_BASE_URL = 'https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws';

export const config = {
  apiBaseUrl: API_BASE_URL,
  maxFileSize: 100 * 1024 * 1024, // 100MB
  allowedFormats: ['mp4', 'avi', 'mov', 'mkv'],
  pollingInterval: 5000,
};
