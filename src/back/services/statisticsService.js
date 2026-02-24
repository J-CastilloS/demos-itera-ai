import databaseService from './databaseService.js';

/**
 * Statistics and Analytics Service
 * Provides comprehensive statistical analysis of invoice data
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */
class StatisticsService {
    constructor() {
        this.db = databaseService;
    }

    /**
     * Calculate comprehensive invoice statistics
     * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
     */
    async getComprehensiveStatistics() {
        try {
            const [
                basicStats,
                vendorStats,
                timeBasedStats,
                currencyStats,
                processingStats
            ] = await Promise.all([
                this.getBasicStatistics(),
                this.getVendorStatistics(),
                this.getTimeBasedStatistics(),
                this.getCurrencyStatistics(),
                this.getProcessingStatistics()
            ]);

            return {
                basic: basicStats,
                vendors: vendorStats,
                timeBased: timeBasedStats,
                currencies: currencyStats,
                processing: processingStats,
                generatedAt: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Failed to generate comprehensive statistics: ${error.message}`);
        }
    }

    /**
     * Get basic statistics - total invoices, amounts, and averages
     * Requirements: 3.1, 3.2, 3.5
     */
    async getBasicStatistics() {
        try {
            const totals = await this.db.get(`
                SELECT 
                    COUNT(*) as total_invoices,
                    COALESCE(SUM(total_amount), 0) as total_amount,
                    COALESCE(AVG(total_amount), 0) as average_amount,
                    COALESCE(MIN(total_amount), 0) as min_amount,
                    COALESCE(MAX(total_amount), 0) as max_amount,
                    COALESCE(SUM(tax_amount), 0) as total_tax,
                    COALESCE(AVG(tax_amount), 0) as average_tax,
                    COALESCE(SUM(subtotal), 0) as total_subtotal,
                    COALESCE(SUM(discount_amount), 0) as total_discounts
                FROM processed_data
            `);

            // Calculate processing times
            const processingTimes = await this.db.get(`
                SELECT 
                    COALESCE(AVG(
                        CASE 
                            WHEN i.updated_at IS NOT NULL AND i.upload_date IS NOT NULL 
                            THEN (julianday(i.updated_at) - julianday(i.upload_date)) * 24 * 60 * 60
                            ELSE NULL 
                        END
                    ), 0) as average_processing_time_seconds
                FROM invoices i
                JOIN processed_data pd ON i.id = pd.document_id
                WHERE i.status = 'completed'
            `);

            return {
                totalInvoices: totals.total_invoices,
                totalAmount: totals.total_amount,
                averageAmount: totals.average_amount,
                minAmount: totals.min_amount,
                maxAmount: totals.max_amount,
                totalTax: totals.total_tax,
                averageTax: totals.average_tax,
                totalSubtotal: totals.total_subtotal,
                totalDiscounts: totals.total_discounts,
                averageProcessingTime: processingTimes.average_processing_time_seconds
            };
        } catch (error) {
            throw new Error(`Failed to calculate basic statistics: ${error.message}`);
        }
    }

    /**
     * Get vendor statistics and rankings
     * Requirements: 3.3
     */
    async getVendorStatistics() {
        try {
            // Top vendors by total amount
            const topVendorsByAmount = await this.db.all(`
                SELECT 
                    vendor_name,
                    COUNT(*) as invoice_count,
                    COALESCE(SUM(total_amount), 0) as total_amount,
                    COALESCE(AVG(total_amount), 0) as average_amount,
                    COALESCE(MIN(total_amount), 0) as min_amount,
                    COALESCE(MAX(total_amount), 0) as max_amount,
                    MIN(invoice_date) as first_invoice_date,
                    MAX(invoice_date) as last_invoice_date
                FROM processed_data
                WHERE vendor_name IS NOT NULL AND vendor_name != ''
                GROUP BY vendor_name
                ORDER BY total_amount DESC
                LIMIT 20
            `);

            // Top vendors by frequency
            const topVendorsByFrequency = await this.db.all(`
                SELECT 
                    vendor_name,
                    COUNT(*) as invoice_count,
                    COALESCE(SUM(total_amount), 0) as total_amount,
                    COALESCE(AVG(total_amount), 0) as average_amount
                FROM processed_data
                WHERE vendor_name IS NOT NULL AND vendor_name != ''
                GROUP BY vendor_name
                ORDER BY invoice_count DESC
                LIMIT 20
            `);

            // Vendor diversity metrics
            const vendorDiversity = await this.db.get(`
                SELECT 
                    COUNT(DISTINCT vendor_name) as unique_vendors,
                    COUNT(*) as total_invoices,
                    CAST(COUNT(DISTINCT vendor_name) AS FLOAT) / COUNT(*) as vendor_diversity_ratio
                FROM processed_data
                WHERE vendor_name IS NOT NULL AND vendor_name != ''
            `);

            return {
                topByAmount: topVendorsByAmount,
                topByFrequency: topVendorsByFrequency,
                diversity: vendorDiversity
            };
        } catch (error) {
            throw new Error(`Failed to calculate vendor statistics: ${error.message}`);
        }
    }

    /**
     * Get time-based statistics and trends
     * Requirements: 3.4, 3.5
     */
    async getTimeBasedStatistics() {
        try {
            // Monthly trends for the last 12 months
            const monthlyTrends = await this.db.all(`
                SELECT 
                    strftime('%Y-%m', invoice_date) as month,
                    COUNT(*) as invoice_count,
                    COALESCE(SUM(total_amount), 0) as total_amount,
                    COALESCE(AVG(total_amount), 0) as average_amount,
                    COALESCE(SUM(tax_amount), 0) as total_tax
                FROM processed_data
                WHERE invoice_date >= date('now', '-12 months')
                    AND invoice_date IS NOT NULL
                GROUP BY strftime('%Y-%m', invoice_date)
                ORDER BY month
            `);

            // Quarterly trends
            const quarterlyTrends = await this.db.all(`
                SELECT 
                    strftime('%Y', invoice_date) as year,
                    CASE 
                        WHEN CAST(strftime('%m', invoice_date) AS INTEGER) <= 3 THEN 'Q1'
                        WHEN CAST(strftime('%m', invoice_date) AS INTEGER) <= 6 THEN 'Q2'
                        WHEN CAST(strftime('%m', invoice_date) AS INTEGER) <= 9 THEN 'Q3'
                        ELSE 'Q4'
                    END as quarter,
                    COUNT(*) as invoice_count,
                    COALESCE(SUM(total_amount), 0) as total_amount,
                    COALESCE(AVG(total_amount), 0) as average_amount
                FROM processed_data
                WHERE invoice_date >= date('now', '-24 months')
                    AND invoice_date IS NOT NULL
                GROUP BY year, quarter
                ORDER BY year, quarter
            `);

            // Day of week patterns
            const dayOfWeekPatterns = await this.db.all(`
                SELECT 
                    CASE strftime('%w', invoice_date)
                        WHEN '0' THEN 'Sunday'
                        WHEN '1' THEN 'Monday'
                        WHEN '2' THEN 'Tuesday'
                        WHEN '3' THEN 'Wednesday'
                        WHEN '4' THEN 'Thursday'
                        WHEN '5' THEN 'Friday'
                        WHEN '6' THEN 'Saturday'
                    END as day_of_week,
                    COUNT(*) as invoice_count,
                    COALESCE(AVG(total_amount), 0) as average_amount
                FROM processed_data
                WHERE invoice_date IS NOT NULL
                GROUP BY strftime('%w', invoice_date)
                ORDER BY strftime('%w', invoice_date)
            `);

            // Growth calculations
            const growthMetrics = await this.calculateGrowthMetrics();

            return {
                monthly: monthlyTrends,
                quarterly: quarterlyTrends,
                dayOfWeek: dayOfWeekPatterns,
                growth: growthMetrics
            };
        } catch (error) {
            throw new Error(`Failed to calculate time-based statistics: ${error.message}`);
        }
    }

    /**
     * Calculate growth metrics (month-over-month, quarter-over-quarter)
     */
    async calculateGrowthMetrics() {
        try {
            // Get current and previous month data
            const currentMonth = await this.db.get(`
                SELECT 
                    COUNT(*) as invoice_count,
                    COALESCE(SUM(total_amount), 0) as total_amount
                FROM processed_data
                WHERE strftime('%Y-%m', invoice_date) = strftime('%Y-%m', 'now')
            `);

            const previousMonth = await this.db.get(`
                SELECT 
                    COUNT(*) as invoice_count,
                    COALESCE(SUM(total_amount), 0) as total_amount
                FROM processed_data
                WHERE strftime('%Y-%m', invoice_date) = strftime('%Y-%m', date('now', '-1 month'))
            `);

            // Calculate growth rates
            const invoiceCountGrowth = previousMonth.invoice_count > 0 
                ? ((currentMonth.invoice_count - previousMonth.invoice_count) / previousMonth.invoice_count) * 100
                : 0;

            const amountGrowth = previousMonth.total_amount > 0
                ? ((currentMonth.total_amount - previousMonth.total_amount) / previousMonth.total_amount) * 100
                : 0;

            return {
                monthOverMonth: {
                    invoiceCount: {
                        current: currentMonth.invoice_count,
                        previous: previousMonth.invoice_count,
                        growthRate: invoiceCountGrowth
                    },
                    totalAmount: {
                        current: currentMonth.total_amount,
                        previous: previousMonth.total_amount,
                        growthRate: amountGrowth
                    }
                }
            };
        } catch (error) {
            throw new Error(`Failed to calculate growth metrics: ${error.message}`);
        }
    }

    /**
     * Get currency breakdown statistics
     * Requirements: 3.2
     */
    async getCurrencyStatistics() {
        try {
            const currencyBreakdown = await this.db.all(`
                SELECT 
                    currency,
                    COUNT(*) as invoice_count,
                    COALESCE(SUM(total_amount), 0) as total_amount,
                    COALESCE(AVG(total_amount), 0) as average_amount,
                    COALESCE(MIN(total_amount), 0) as min_amount,
                    COALESCE(MAX(total_amount), 0) as max_amount,
                    ROUND(
                        CAST(COUNT(*) AS FLOAT) * 100.0 / 
                        (SELECT COUNT(*) FROM processed_data WHERE currency IS NOT NULL), 
                        2
                    ) as percentage
                FROM processed_data
                WHERE currency IS NOT NULL AND currency != ''
                GROUP BY currency
                ORDER BY total_amount DESC
            `);

            return {
                breakdown: currencyBreakdown,
                totalCurrencies: currencyBreakdown.length
            };
        } catch (error) {
            throw new Error(`Failed to calculate currency statistics: ${error.message}`);
        }
    }

    /**
     * Get processing-related statistics
     * Requirements: 3.5
     */
    async getProcessingStatistics() {
        try {
            // Processing method breakdown
            const processingMethods = await this.db.all(`
                SELECT 
                    extraction_method,
                    COUNT(*) as count,
                    COALESCE(AVG(confidence), 0) as average_confidence,
                    COALESCE(MIN(confidence), 0) as min_confidence,
                    COALESCE(MAX(confidence), 0) as max_confidence,
                    ROUND(
                        CAST(COUNT(*) AS FLOAT) * 100.0 / 
                        (SELECT COUNT(*) FROM processed_data WHERE extraction_method IS NOT NULL), 
                        2
                    ) as percentage
                FROM processed_data
                WHERE extraction_method IS NOT NULL
                GROUP BY extraction_method
                ORDER BY count DESC
            `);

            // Status breakdown
            const statusBreakdown = await this.db.all(`
                SELECT 
                    status,
                    COUNT(*) as count,
                    ROUND(
                        CAST(COUNT(*) AS FLOAT) * 100.0 / 
                        (SELECT COUNT(*) FROM invoices), 
                        2
                    ) as percentage
                FROM invoices
                GROUP BY status
                ORDER BY count DESC
            `);

            // Confidence distribution
            const confidenceDistribution = await this.db.all(`
                SELECT 
                    CASE 
                        WHEN confidence >= 0.9 THEN 'High (90%+)'
                        WHEN confidence >= 0.7 THEN 'Medium (70-89%)'
                        WHEN confidence >= 0.5 THEN 'Low (50-69%)'
                        ELSE 'Very Low (<50%)'
                    END as confidence_range,
                    COUNT(*) as count,
                    ROUND(
                        CAST(COUNT(*) AS FLOAT) * 100.0 / 
                        (SELECT COUNT(*) FROM processed_data WHERE confidence IS NOT NULL), 
                        2
                    ) as percentage
                FROM processed_data
                WHERE confidence IS NOT NULL
                GROUP BY confidence_range
                ORDER BY 
                    CASE confidence_range
                        WHEN 'High (90%+)' THEN 1
                        WHEN 'Medium (70-89%)' THEN 2
                        WHEN 'Low (50-69%)' THEN 3
                        WHEN 'Very Low (<50%)' THEN 4
                    END
            `);

            // Error analysis
            const errorAnalysis = await this.db.all(`
                SELECT 
                    COALESCE(error_message, 'Unknown Error') as error_type,
                    COUNT(*) as count
                FROM invoices
                WHERE status = 'error' AND error_message IS NOT NULL
                GROUP BY error_message
                ORDER BY count DESC
                LIMIT 10
            `);

            return {
                methods: processingMethods,
                status: statusBreakdown,
                confidence: confidenceDistribution,
                errors: errorAnalysis
            };
        } catch (error) {
            throw new Error(`Failed to calculate processing statistics: ${error.message}`);
        }
    }

    /**
     * Get statistics for a specific time period
     */
    async getStatisticsForPeriod(startDate, endDate) {
        try {
            const stats = await this.db.get(`
                SELECT 
                    COUNT(*) as invoice_count,
                    COALESCE(SUM(total_amount), 0) as total_amount,
                    COALESCE(AVG(total_amount), 0) as average_amount,
                    COUNT(DISTINCT vendor_name) as unique_vendors,
                    COUNT(DISTINCT currency) as unique_currencies
                FROM processed_data
                WHERE invoice_date BETWEEN ? AND ?
            `, [startDate, endDate]);

            return stats;
        } catch (error) {
            throw new Error(`Failed to get statistics for period: ${error.message}`);
        }
    }

    /**
     * Get top performing metrics for dashboard
     */
    async getDashboardMetrics() {
        try {
            const [basicStats, topVendor, recentTrend] = await Promise.all([
                this.getBasicStatistics(),
                this.db.get(`
                    SELECT vendor_name, COALESCE(SUM(total_amount), 0) as total_amount
                    FROM processed_data
                    WHERE vendor_name IS NOT NULL
                    GROUP BY vendor_name
                    ORDER BY total_amount DESC
                    LIMIT 1
                `),
                this.db.get(`
                    SELECT 
                        COUNT(*) as recent_invoices,
                        COALESCE(SUM(total_amount), 0) as recent_amount
                    FROM processed_data
                    WHERE invoice_date >= date('now', '-30 days')
                `)
            ]);

            return {
                totalInvoices: basicStats.totalInvoices,
                totalAmount: basicStats.totalAmount,
                averageAmount: basicStats.averageAmount,
                topVendor: topVendor?.vendor_name || 'N/A',
                topVendorAmount: topVendor?.total_amount || 0,
                recentInvoices: recentTrend.recent_invoices,
                recentAmount: recentTrend.recent_amount,
                averageProcessingTime: basicStats.averageProcessingTime
            };
        } catch (error) {
            throw new Error(`Failed to get dashboard metrics: ${error.message}`);
        }
    }
}

// Create singleton instance
const statisticsService = new StatisticsService();

export default statisticsService;