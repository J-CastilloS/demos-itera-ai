import express from 'express';
import databaseService from '../services/databaseService.js';

const router = express.Router();

/**
 * GET /api/dashboard
 * Get dashboard data combining key metrics and recent activity
 */
router.get('/', async (req, res, next) => {
  try {
    // Get basic statistics
    const statistics = await databaseService.getInvoiceStatistics();
    
    // Get recent invoices (last 10)
    const recentInvoices = await databaseService.getAllInvoices({ limit: 10 });
    
    // Get processing status breakdown
    const statusBreakdown = await databaseService.all(`
      SELECT 
        status,
        COUNT(*) as count
      FROM invoices
      GROUP BY status
    `);

    // Get recent processing activity (last 24 hours)
    const recentActivity = await databaseService.all(`
      SELECT 
        i.filename,
        i.status,
        i.upload_date,
        i.updated_at,
        pd.vendor_name,
        pd.total_amount,
        pd.currency
      FROM invoices i
      LEFT JOIN processed_data pd ON i.id = pd.document_id
      WHERE i.upload_date >= datetime('now', '-24 hours')
      ORDER BY i.upload_date DESC
      LIMIT 20
    `);

    // Get top vendors (last 30 days)
    const topVendorsRecent = await databaseService.all(`
      SELECT 
        vendor_name,
        COUNT(*) as invoice_count,
        COALESCE(SUM(total_amount), 0) as total_amount
      FROM processed_data
      WHERE created_at >= datetime('now', '-30 days')
        AND vendor_name IS NOT NULL
      GROUP BY vendor_name
      ORDER BY total_amount DESC
      LIMIT 5
    `);

    // Calculate processing efficiency
    const processingStats = await databaseService.get(`
      SELECT 
        COUNT(*) as total_processed,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'error' THEN 1 END) as errors,
        COUNT(CASE WHEN status = 'processing' THEN 1 END) as in_progress,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending
      FROM invoices
    `);

    const dashboardData = {
      summary: {
        totalInvoices: statistics.totalInvoices,
        totalAmount: statistics.totalAmount,
        averageAmount: statistics.averageAmount,
        processingEfficiency: processingStats.total_processed > 0 
          ? (processingStats.completed / processingStats.total_processed * 100).toFixed(1)
          : 0
      },
      statusBreakdown: statusBreakdown.reduce((acc, item) => {
        acc[item.status] = item.count;
        return acc;
      }, {}),
      recentInvoices: recentInvoices.slice(0, 5), // Show only 5 most recent
      recentActivity,
      topVendorsRecent,
      monthlyTrends: statistics.monthlyTrends.slice(-6), // Last 6 months
      processingStats: {
        total: processingStats.total_processed,
        completed: processingStats.completed,
        errors: processingStats.errors,
        inProgress: processingStats.in_progress,
        pending: processingStats.pending
      }
    };

    res.json({
      success: true,
      data: dashboardData,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/dashboard/alerts
 * Get system alerts and notifications
 */
router.get('/alerts', async (req, res, next) => {
  try {
    const alerts = [];

    // Check for stuck processing (processing for more than 1 hour)
    const stuckProcessing = await databaseService.all(`
      SELECT COUNT(*) as count
      FROM invoices
      WHERE status = 'processing' 
        AND updated_at < datetime('now', '-1 hour')
    `);

    if (stuckProcessing[0]?.count > 0) {
      alerts.push({
        type: 'warning',
        message: `${stuckProcessing[0].count} invoice(s) have been processing for over 1 hour`,
        action: 'Check processing queue'
      });
    }

    // Check for high error rate (more than 10% in last 24 hours)
    const errorRate = await databaseService.get(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'error' THEN 1 END) as errors
      FROM invoices
      WHERE upload_date >= datetime('now', '-24 hours')
    `);

    if (errorRate.total > 0 && (errorRate.errors / errorRate.total) > 0.1) {
      alerts.push({
        type: 'error',
        message: `High error rate: ${((errorRate.errors / errorRate.total) * 100).toFixed(1)}% in last 24 hours`,
        action: 'Review error logs'
      });
    }

    // Check for low confidence extractions (average confidence < 70% in last 24 hours)
    const lowConfidence = await databaseService.get(`
      SELECT AVG(confidence) as avg_confidence
      FROM processed_data
      WHERE created_at >= datetime('now', '-24 hours')
    `);

    if (lowConfidence.avg_confidence && lowConfidence.avg_confidence < 0.7) {
      alerts.push({
        type: 'info',
        message: `Low extraction confidence: ${(lowConfidence.avg_confidence * 100).toFixed(1)}% average in last 24 hours`,
        action: 'Review document quality'
      });
    }

    res.json({
      success: true,
      data: alerts
    });
  } catch (error) {
    next(error);
  }
});

export default router;