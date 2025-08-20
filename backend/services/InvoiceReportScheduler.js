/**
 * Invoice Report Scheduler Service
 * Handles automated email reports for invoices (weekly, monthly, yearly)
 */

const cron = require('node-cron');
const { Invoice, POSTransaction, POSTransactionItem, Customer } = require('../models');
const InvoiceExportService = require('./InvoiceExportService');
const EmailService = require('./EmailService');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

class InvoiceReportScheduler {
  constructor() {
    this.scheduledJobs = new Map();
    this.isInitialized = false;
  }

  /**
   * Initialize the scheduler with default schedules
   */
  async initialize() {
    try {
      if (this.isInitialized) {
        logger.warn('Invoice report scheduler already initialized');
        return;
      }

      // Schedule weekly reports (every Monday at 9:00 AM)
      this.scheduleWeeklyReport();

      // Schedule monthly reports (1st day of month at 10:00 AM)
      this.scheduleMonthlyReport();

      // Schedule yearly reports (1st January at 11:00 AM)
      this.scheduleYearlyReport();

      this.isInitialized = true;
      logger.info('Invoice report scheduler initialized successfully');

    } catch (error) {
      logger.error('Failed to initialize invoice report scheduler:', error);
      throw error;
    }
  }

  /**
   * Schedule weekly invoice reports
   */
  scheduleWeeklyReport() {
    // Every Monday at 9:00 AM
    const weeklyJob = cron.schedule('0 9 * * 1', async () => {
      logger.info('Running weekly invoice report...');
      await this.generateAndSendReport('weekly');
    }, {
      scheduled: false,
      timezone: 'Asia/Kolkata'
    });

    this.scheduledJobs.set('weekly', weeklyJob);
    weeklyJob.start();
    logger.info('Weekly invoice report scheduled for Mondays at 9:00 AM');
  }

  /**
   * Schedule monthly invoice reports
   */
  scheduleMonthlyReport() {
    // 1st day of every month at 10:00 AM
    const monthlyJob = cron.schedule('0 10 1 * *', async () => {
      logger.info('Running monthly invoice report...');
      await this.generateAndSendReport('monthly');
    }, {
      scheduled: false,
      timezone: 'Asia/Kolkata'
    });

    this.scheduledJobs.set('monthly', monthlyJob);
    monthlyJob.start();
    logger.info('Monthly invoice report scheduled for 1st of every month at 10:00 AM');
  }

  /**
   * Schedule yearly invoice reports
   */
  scheduleYearlyReport() {
    // 1st January at 11:00 AM
    const yearlyJob = cron.schedule('0 11 1 1 *', async () => {
      logger.info('Running yearly invoice report...');
      await this.generateAndSendReport('yearly');
    }, {
      scheduled: false,
      timezone: 'Asia/Kolkata'
    });

    this.scheduledJobs.set('yearly', yearlyJob);
    yearlyJob.start();
    logger.info('Yearly invoice report scheduled for January 1st at 11:00 AM');
  }

  /**
   * Generate and send report for specified period
   * @param {string} period - Report period (weekly, monthly, yearly)
   */
  async generateAndSendReport(period) {
    try {
      logger.info(`Generating ${period} invoice report...`);

      // Calculate date range
      const dateRange = this.calculateDateRange(period);
      
      // Get invoice statistics
      const statistics = await this.getInvoiceStatistics(dateRange);
      
      // Get invoices for the period
      const invoices = await this.getInvoicesForPeriod(dateRange);
      
      if (invoices.length === 0) {
        logger.info(`No invoices found for ${period} report`);
        return;
      }

      // Generate Excel report
      const invoiceIds = invoices.map(invoice => invoice.id);
      const excelBuffer = await InvoiceExportService.generateInvoicesExcel(invoiceIds);

      // Get email recipients
      const recipients = await this.getEmailRecipients();
      
      if (recipients.length === 0) {
        logger.warn('No email recipients configured for invoice reports');
        return;
      }

      // Send email report
      const reportData = {
        recipients,
        reportType: 'automated',
        period,
        excelBuffer,
        statistics
      };

      const result = await EmailService.sendInvoiceReport(reportData);
      
      if (result.success) {
        logger.info(`${period} invoice report sent successfully to ${recipients.join(', ')}`);
      } else {
        logger.error(`Failed to send ${period} invoice report:`, result.error);
      }

    } catch (error) {
      logger.error(`Error generating ${period} invoice report:`, error);
    }
  }

  /**
   * Calculate date range for period
   * @param {string} period - Report period
   * @returns {Object} - Date range object
   */
  calculateDateRange(period) {
    const now = new Date();
    let startDate, endDate;

    switch (period) {
      case 'weekly':
        // Last 7 days
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        endDate = now;
        break;

      case 'monthly':
        // Previous month
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        startDate = lastMonth;
        endDate = new Date(now.getFullYear(), now.getMonth(), 0); // Last day of previous month
        break;

      case 'yearly':
        // Previous year
        startDate = new Date(now.getFullYear() - 1, 0, 1);
        endDate = new Date(now.getFullYear() - 1, 11, 31);
        break;

      default:
        throw new Error(`Invalid period: ${period}`);
    }

    return { startDate, endDate };
  }

  /**
   * Get invoice statistics for date range
   * @param {Object} dateRange - Date range object
   * @returns {Promise<Object>} - Statistics object
   */
  async getInvoiceStatistics(dateRange) {
    try {
      const { startDate, endDate } = dateRange;

      const whereClause = {
        created_at: {
          [Op.between]: [startDate, endDate]
        }
      };

      // Total invoices
      const totalInvoices = await Invoice.count({ where: whereClause });

      // Paid invoices
      const paidInvoices = await Invoice.count({
        where: { ...whereClause, status: 'paid' }
      });

      // Pending invoices
      const pendingInvoices = await Invoice.count({
        where: { ...whereClause, status: { [Op.in]: ['draft', 'sent'] } }
      });

      // Overdue invoices
      const overdueInvoices = await Invoice.count({
        where: { ...whereClause, status: 'overdue' }
      });

      // Total revenue (paid invoices only)
      const revenueResult = await Invoice.findAll({
        attributes: [
          [require('sequelize').fn('SUM', require('sequelize').col('total_amount')), 'total_revenue']
        ],
        where: { ...whereClause, status: 'paid' },
        raw: true
      });

      const totalRevenue = parseFloat(revenueResult[0]?.total_revenue || 0);

      // Pending amount
      const pendingResult = await Invoice.findAll({
        attributes: [
          [require('sequelize').fn('SUM', require('sequelize').col('total_amount')), 'pending_amount']
        ],
        where: { ...whereClause, status: { [Op.in]: ['draft', 'sent', 'overdue'] } },
        raw: true
      });

      const pendingAmount = parseFloat(pendingResult[0]?.pending_amount || 0);

      return {
        totalInvoices,
        paidInvoices,
        pendingInvoices,
        overdueInvoices,
        totalRevenue,
        pendingAmount
      };

    } catch (error) {
      logger.error('Error getting invoice statistics:', error);
      throw error;
    }
  }

  /**
   * Get invoices for specified period
   * @param {Object} dateRange - Date range object
   * @returns {Promise<Array>} - Array of invoices
   */
  async getInvoicesForPeriod(dateRange) {
    try {
      const { startDate, endDate } = dateRange;

      return await Invoice.findAll({
        where: {
          created_at: {
            [Op.between]: [startDate, endDate]
          }
        },
        include: [
          {
            model: Customer,
            as: 'customer',
            required: false
          },
          {
            model: POSTransaction,
            as: 'transaction',
            required: false,
            include: [
              {
                model: POSTransactionItem,
                as: 'items'
              }
            ]
          }
        ],
        order: [['created_at', 'DESC']]
      });

    } catch (error) {
      logger.error('Error getting invoices for period:', error);
      throw error;
    }
  }

  /**
   * Get email recipients for reports
   * @returns {Promise<Array>} - Array of email addresses
   */
  async getEmailRecipients() {
    try {
      // Get from environment variables or database configuration
      const recipients = [];

      // Business owner email
      if (process.env.BUSINESS_OWNER_EMAIL) {
        recipients.push(process.env.BUSINESS_OWNER_EMAIL);
      }

      // CA email
      if (process.env.CA_EMAIL) {
        recipients.push(process.env.CA_EMAIL);
      }

      // Additional recipients from environment
      if (process.env.ADDITIONAL_REPORT_EMAILS) {
        const additionalEmails = process.env.ADDITIONAL_REPORT_EMAILS.split(',');
        recipients.push(...additionalEmails.map(email => email.trim()));
      }

      // Default fallback (should be configured properly in production)
      if (recipients.length === 0) {
        logger.warn('No email recipients configured, using default admin email');
        recipients.push(process.env.ADMIN_EMAIL || 'admin@example.com');
      }

      return recipients.filter(email => email && email.includes('@'));

    } catch (error) {
      logger.error('Error getting email recipients:', error);
      return [];
    }
  }

  /**
   * Manually trigger a report
   * @param {string} period - Report period
   * @returns {Promise<Object>} - Result object
   */
  async triggerManualReport(period) {
    try {
      logger.info(`Manually triggering ${period} invoice report...`);
      await this.generateAndSendReport(period);
      
      return {
        success: true,
        message: `${period} report generated and sent successfully`
      };

    } catch (error) {
      logger.error(`Error triggering manual ${period} report:`, error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Stop all scheduled jobs
   */
  stopAllJobs() {
    this.scheduledJobs.forEach((job, period) => {
      job.stop();
      logger.info(`Stopped ${period} invoice report schedule`);
    });
    
    this.scheduledJobs.clear();
    this.isInitialized = false;
    logger.info('All invoice report schedules stopped');
  }

  /**
   * Get status of all scheduled jobs
   * @returns {Object} - Status object
   */
  getScheduleStatus() {
    const status = {};
    
    this.scheduledJobs.forEach((job, period) => {
      status[period] = {
        running: job.running,
        scheduled: true
      };
    });

    return {
      initialized: this.isInitialized,
      schedules: status
    };
  }
}

// Create singleton instance
const invoiceReportScheduler = new InvoiceReportScheduler();

module.exports = invoiceReportScheduler;
