import express from 'express';
import statisticsService from '../services/statisticsService.js';

const router = express.Router();

/**
 * GET /api/statistics
 * Get comprehensive invoice statistics
 */
router.get('/', async (req, res, next) => {
  try {
    const statistics = await statisticsService.getComprehensiveStatistics();
    
    res.json({
      success: true,
      data: statistics
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/statistics/summary
 * Get basic summary statistics
 */
router.get('/summary', async (req, res, next) => {
  try {
    const statistics = await statisticsService.getBasicStatistics();
    
    res.json({
      success: true,
      data: statistics
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/statistics/dashboard
 * Get key metrics for dashboard display
 */
router.get('/dashboard', async (req, res, next) => {
  try {
    const metrics = await statisticsService.getDashboardMetrics();
    
    res.json({
      success: true,
      data: metrics
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/statistics/vendors
 * Get vendor-specific statistics
 */
router.get('/vendors', async (req, res, next) => {
  try {
    const vendorStats = await statisticsService.getVendorStatistics();
    
    res.json({
      success: true,
      data: vendorStats
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/statistics/trends
 * Get time-based trends
 */
router.get('/trends', async (req, res, next) => {
  try {
    const timeBasedStats = await statisticsService.getTimeBasedStatistics();
    
    res.json({
      success: true,
      data: timeBasedStats
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/statistics/currencies
 * Get currency breakdown
 */
router.get('/currencies', async (req, res, next) => {
  try {
    const currencyStats = await statisticsService.getCurrencyStatistics();

    res.json({
      success: true,
      data: currencyStats
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/statistics/processing
 * Get processing-related statistics
 */
router.get('/processing', async (req, res, next) => {
  try {
    const processingStats = await statisticsService.getProcessingStatistics();

    res.json({
      success: true,
      data: processingStats
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/statistics/period
 * Get statistics for a specific time period
 */
router.get('/period', async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Both startDate and endDate are required'
      });
    }

    const periodStats = await statisticsService.getStatisticsForPeriod(startDate, endDate);

    res.json({
      success: true,
      data: periodStats,
      meta: {
        startDate,
        endDate
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;