import express from 'express';
import processingPipeline from '../services/processingPipeline.js';
import serviceSelector from '../services/serviceSelector.js';
import path from 'path';
import { existsSync } from 'fs';

const router = express.Router();

/**
 * Get processing pipeline status and statistics
 */
router.get('/status', async (req, res) => {
    try {
        const stats = processingPipeline.getStats();
        const health = await processingPipeline.getHealthStatus();
        
        res.json({
            success: true,
            data: {
                ...stats,
                health
            }
        });
    } catch (error) {
        console.error('Failed to get processing status:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Get processing pipeline health check
 */
router.get('/health', async (req, res) => {
    try {
        const health = await processingPipeline.getHealthStatus();
        
        const statusCode = health.status === 'healthy' ? 200 : 503;
        res.status(statusCode).json({
            success: health.status === 'healthy',
            data: health
        });
    } catch (error) {
        console.error('Failed to get processing health:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Manually trigger processing of a specific file
 */
router.post('/process', async (req, res) => {
    try {
        const { filename } = req.body;
        
        if (!filename) {
            return res.status(400).json({
                success: false,
                error: 'Filename is required'
            });
        }

        // Construct full file path
        const filePath = path.join(process.cwd(), 'docs', filename);
        
        // Check if file exists
        if (!existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                error: 'File not found'
            });
        }

        // Process the file
        const result = await processingPipeline.processFile(filePath);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('Failed to process file manually:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Start the processing pipeline (if stopped)
 */
router.post('/start', async (req, res) => {
    try {
        await processingPipeline.start();
        
        res.json({
            success: true,
            message: 'Processing pipeline started'
        });
    } catch (error) {
        console.error('Failed to start processing pipeline:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Stop the processing pipeline
 */
router.post('/stop', async (req, res) => {
    try {
        await processingPipeline.stop();
        
        res.json({
            success: true,
            message: 'Processing pipeline stopped'
        });
    } catch (error) {
        console.error('Failed to stop processing pipeline:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Cleanup old completed/failed tasks
 */
router.post('/cleanup', (req, res) => {
    try {
        const { maxAge } = req.body;
        const maxAgeMs = maxAge ? parseInt(maxAge) * 1000 : undefined;
        
        processingPipeline.cleanup(maxAgeMs);
        
        res.json({
            success: true,
            message: 'Cleanup completed'
        });
    } catch (error) {
        console.error('Failed to cleanup processing queue:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Get service selector statistics and health
 */
router.get('/services', async (req, res) => {
    try {
        const stats = serviceSelector.getStats();
        
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Failed to get service selector stats:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Update fallback strategy
 */
router.post('/services/strategy', (req, res) => {
    try {
        const { strategy } = req.body;
        
        if (!strategy) {
            return res.status(400).json({
                success: false,
                error: 'Strategy is required'
            });
        }
        
        serviceSelector.setFallbackStrategy(strategy);
        
        res.json({
            success: true,
            message: `Fallback strategy updated to: ${strategy}`
        });
    } catch (error) {
        console.error('Failed to update fallback strategy:', error.message);
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Force health check for all services
 */
router.post('/services/health-check', async (req, res) => {
    try {
        const healthResults = await serviceSelector.forceHealthCheck();
        
        res.json({
            success: true,
            data: healthResults
        });
    } catch (error) {
        console.error('Failed to force health check:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * Analyze a document and get service recommendation (without processing)
 */
router.post('/services/analyze', async (req, res) => {
    try {
        const { filename, options = {} } = req.body;
        
        if (!filename) {
            return res.status(400).json({
                success: false,
                error: 'Filename is required'
            });
        }

        // Construct full file path
        const filePath = path.join(process.cwd(), 'docs', filename);
        
        // Check if file exists
        if (!existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                error: 'File not found'
            });
        }

        // Get service recommendation
        const serviceSelection = await serviceSelector.selectService(filePath, options);
        
        res.json({
            success: true,
            data: serviceSelection
        });
    } catch (error) {
        console.error('Failed to analyze document:', error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

export default router;