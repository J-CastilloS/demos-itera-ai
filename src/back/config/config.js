import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from root directory
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

/**
 * Configuration management for the invoice processing system
 * Loads and validates environment variables and provides defaults
 */
class Config {
  constructor() {
    this.validateRequiredEnvVars();
  }

  // Server Configuration
  get server() {
    return {
      port: parseInt(process.env.PORT) || 3001,
      environment: process.env.NODE_ENV || 'development',
      frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173'
    };
  }

  // AWS Configuration
  get aws() {
    return {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || (process.env.NODE_ENV === 'test' ? 'test-key' : undefined),
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || (process.env.NODE_ENV === 'test' ? 'test-secret' : undefined),
      region: process.env.AWS_REGION || 'us-east-1',
      textract: {
        confidenceThreshold: parseFloat(process.env.TEXTRACT_CONFIDENCE_THRESHOLD) || 0.8
      },
      bedrock: {
        modelId: process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0'
      }
    };
  }

  // Database Configuration
  get database() {
    const dbPath = process.env.DATABASE_PATH || './db/database.db';
    // If running from src/back, adjust path to point to root
    const adjustedPath = dbPath.startsWith('./') 
      ? path.resolve(process.cwd(), '../../', dbPath)
      : dbPath;
      
    return {
      path: adjustedPath,
      // SQLite specific options
      options: {
        busyTimeout: 30000, // 30 seconds
        enableForeignKeys: true
      }
    };
  }

  // File Processing Configuration
  get fileProcessing() {
    const docsDir = process.env.DOCS_DIRECTORY || './docs';
    // If running from src/back, adjust path to point to root
    const adjustedDocsDir = docsDir.startsWith('./') 
      ? path.resolve(process.cwd(), '../../', docsDir)
      : docsDir;
      
    return {
      docsDirectory: adjustedDocsDir,
      allowedExtensions: ['.pdf', '.png', '.jpg', '.jpeg'],
      maxFileSize: 50 * 1024 * 1024, // 50MB
      processingTimeout: parseInt(process.env.PROCESSING_TIMEOUT) || 300000, // 5 minutes
      retryAttempts: parseInt(process.env.RETRY_ATTEMPTS) || 3,
      retryDelay: parseInt(process.env.RETRY_DELAY) || 5000 // 5 seconds
    };
  }

  // Logging Configuration
  get logging() {
    return {
      level: process.env.LOG_LEVEL || 'info',
      enableConsole: process.env.ENABLE_CONSOLE_LOGGING !== 'false',
      enableFile: process.env.ENABLE_FILE_LOGGING === 'true',
      logDirectory: process.env.LOG_DIRECTORY || './logs'
    };
  }

  // CORS Configuration
  get cors() {
    const isDevelopment = this.server.environment === 'development';
    return {
      origin: isDevelopment 
        ? ['http://localhost:5173', 'http://localhost:3000'] 
        : [this.server.frontendUrl],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    };
  }

  // Validation Configuration
  get validation() {
    return {
      invoice: {
        requiredFields: ['filename', 'filePath'],
        maxFilenameLength: 255
      },
      api: {
        maxRequestSize: '50mb',
        rateLimitWindow: 15 * 60 * 1000, // 15 minutes
        rateLimitMax: 100 // requests per window
      }
    };
  }

  /**
   * Validate required environment variables
   */
  validateRequiredEnvVars() {
    // Skip validation in test environment
    if (process.env.NODE_ENV === 'test') {
      return;
    }

    const required = [
      'AWS_ACCESS_KEY_ID',
      'AWS_SECRET_ACCESS_KEY'
    ];

    const missing = required.filter(key => !process.env[key]);
    
    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
  }

  /**
   * Get configuration for specific service
   */
  getServiceConfig(serviceName) {
    switch (serviceName) {
      case 'textract':
        return {
          region: this.aws.region,
          credentials: {
            accessKeyId: this.aws.accessKeyId,
            secretAccessKey: this.aws.secretAccessKey
          },
          confidenceThreshold: this.aws.textract.confidenceThreshold
        };
      
      case 'bedrock':
        return {
          region: this.aws.region,
          credentials: {
            accessKeyId: this.aws.accessKeyId,
            secretAccessKey: this.aws.secretAccessKey
          },
          modelId: this.aws.bedrock.modelId
        };
      
      case 'database':
        return {
          path: this.database.path,
          options: this.database.options
        };
      
      default:
        throw new Error(`Unknown service: ${serviceName}`);
    }
  }

  /**
   * Check if running in development mode
   */
  isDevelopment() {
    return this.server.environment === 'development';
  }

  /**
   * Check if running in production mode
   */
  isProduction() {
    return this.server.environment === 'production';
  }

  /**
   * Get full configuration object (for debugging)
   */
  getAll() {
    return {
      server: this.server,
      aws: {
        ...this.aws,
        // Hide sensitive data
        accessKeyId: this.aws.accessKeyId ? '***' : undefined,
        secretAccessKey: this.aws.secretAccessKey ? '***' : undefined
      },
      database: this.database,
      fileProcessing: this.fileProcessing,
      logging: this.logging,
      cors: this.cors,
      validation: this.validation
    };
  }
}

// Create singleton instance
const config = new Config();

export default config;