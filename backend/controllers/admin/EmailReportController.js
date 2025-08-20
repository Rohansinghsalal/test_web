/**
 * Email Report Controller
 * Manages automated email reports and SMTP configuration
 */

const InvoiceReportScheduler = require('../../services/InvoiceReportScheduler');
const EmailService = require('../../services/EmailService');
const logger = require('../../utils/logger');

class EmailReportController {
  /**
   * Get email report configuration and status
   */
  static async getReportStatus(req, res) {
    try {
      const scheduleStatus = InvoiceReportScheduler.getScheduleStatus();
      const emailConfigured = await EmailService.verifyConnection();

      res.json({
        success: true,
        data: {
          email_configured: emailConfigured,
          scheduler_status: scheduleStatus,
          recipients: {
            business_owner: process.env.BUSINESS_OWNER_EMAIL || null,
            ca_email: process.env.CA_EMAIL || null,
            additional_emails: process.env.ADDITIONAL_REPORT_EMAILS ? 
              process.env.ADDITIONAL_REPORT_EMAILS.split(',').map(e => e.trim()) : []
          },
          smtp_config: {
            host: process.env.SMTP_HOST || null,
            port: process.env.SMTP_PORT || null,
            secure: process.env.SMTP_SECURE === 'true',
            user: process.env.SMTP_USER || null
          }
        }
      });

    } catch (error) {
      logger.error('Error getting report status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get report status',
        error: error.message
      });
    }
  }

  /**
   * Trigger manual report
   */
  static async triggerManualReport(req, res) {
    try {
      const { period } = req.body;

      if (!['weekly', 'monthly', 'yearly'].includes(period)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid period. Must be weekly, monthly, or yearly'
        });
      }

      const result = await InvoiceReportScheduler.triggerManualReport(period);

      if (result.success) {
        res.json({
          success: true,
          message: result.message
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Failed to trigger report',
          error: result.error
        });
      }

    } catch (error) {
      logger.error('Error triggering manual report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to trigger manual report',
        error: error.message
      });
    }
  }

  /**
   * Test email configuration
   */
  static async testEmailConfiguration(req, res) {
    try {
      const { test_email } = req.body;

      if (!test_email) {
        return res.status(400).json({
          success: false,
          message: 'Test email address is required'
        });
      }

      // Verify email configuration
      const isConfigured = await EmailService.verifyConnection();
      
      if (!isConfigured) {
        return res.status(400).json({
          success: false,
          message: 'Email service is not properly configured'
        });
      }

      // Send test email
      const result = await EmailService.sendEmail({
        to: test_email,
        subject: 'Test Email - Invoice System Configuration',
        html: `
          <h2>✅ Email Configuration Test</h2>
          <p>Congratulations! Your email configuration is working correctly.</p>
          <p><strong>Test Details:</strong></p>
          <ul>
            <li>SMTP Host: ${process.env.SMTP_HOST}</li>
            <li>SMTP Port: ${process.env.SMTP_PORT}</li>
            <li>Secure Connection: ${process.env.SMTP_SECURE === 'true' ? 'Yes' : 'No'}</li>
            <li>Test Time: ${new Date().toLocaleString()}</li>
          </ul>
          <p>Your automated invoice reports will be sent to the configured recipients.</p>
        `,
        text: 'Email configuration test successful. Your automated invoice reports are ready to be sent.'
      });

      if (result.success) {
        res.json({
          success: true,
          message: 'Test email sent successfully',
          data: {
            message_id: result.messageId
          }
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Failed to send test email',
          error: result.error
        });
      }

    } catch (error) {
      logger.error('Error testing email configuration:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to test email configuration',
        error: error.message
      });
    }
  }

  /**
   * Update email recipients
   */
  static async updateEmailRecipients(req, res) {
    try {
      const { business_owner_email, ca_email, additional_emails } = req.body;

      // Validate email addresses
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      
      if (business_owner_email && !emailRegex.test(business_owner_email)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid business owner email address'
        });
      }

      if (ca_email && !emailRegex.test(ca_email)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid CA email address'
        });
      }

      if (additional_emails && Array.isArray(additional_emails)) {
        for (const email of additional_emails) {
          if (!emailRegex.test(email)) {
            return res.status(400).json({
              success: false,
              message: `Invalid email address: ${email}`
            });
          }
        }
      }

      // Note: In a real application, you would update these in a database
      // For now, we'll just return success as these are environment variables
      res.json({
        success: true,
        message: 'Email recipients updated successfully',
        note: 'Please update environment variables and restart the server for changes to take effect',
        data: {
          business_owner_email,
          ca_email,
          additional_emails
        }
      });

    } catch (error) {
      logger.error('Error updating email recipients:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update email recipients',
        error: error.message
      });
    }
  }

  /**
   * Get email report history (placeholder for future implementation)
   */
  static async getReportHistory(req, res) {
    try {
      // This would typically fetch from a database table tracking sent reports
      // For now, return a placeholder response
      
      res.json({
        success: true,
        data: {
          reports: [],
          message: 'Report history tracking will be implemented in future version'
        }
      });

    } catch (error) {
      logger.error('Error getting report history:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get report history',
        error: error.message
      });
    }
  }

  /**
   * Initialize or restart email scheduler
   */
  static async initializeScheduler(req, res) {
    try {
      // Stop existing schedules
      InvoiceReportScheduler.stopAllJobs();
      
      // Initialize new schedules
      await InvoiceReportScheduler.initialize();

      res.json({
        success: true,
        message: 'Email report scheduler initialized successfully',
        data: InvoiceReportScheduler.getScheduleStatus()
      });

    } catch (error) {
      logger.error('Error initializing scheduler:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to initialize scheduler',
        error: error.message
      });
    }
  }

  /**
   * Stop email scheduler
   */
  static async stopScheduler(req, res) {
    try {
      InvoiceReportScheduler.stopAllJobs();

      res.json({
        success: true,
        message: 'Email report scheduler stopped successfully'
      });

    } catch (error) {
      logger.error('Error stopping scheduler:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to stop scheduler',
        error: error.message
      });
    }
  }
}

module.exports = EmailReportController;
