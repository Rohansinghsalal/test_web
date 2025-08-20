/**
 * Email Service
 * Handles sending emails through configured transport
 */
const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');
const Handlebars = require('handlebars');
const appConfig = require('../config/app');
const logger = require('../utils/logger');

class EmailService {
  constructor() {
    this.transporter = null;
    this.emailConfig = appConfig.email;
    this.templateCache = {};
    
    this._initTransporter();
  }

  /**
   * Initialize nodemailer transporter
   * @private
   */
  _initTransporter() {
    // Only initialize if email is enabled
    if (this.emailConfig.enabled) {
      this.transporter = nodemailer.createTransport(this.emailConfig.transport);
    }
  }

  /**
   * Load an email template and compile with Handlebars
   * @param {string} templateName - Name of the template file without extension
   * @returns {Promise<Function>} - Compiled Handlebars template
   * @private
   */
  async _loadTemplate(templateName) {
    try {
      // Check if template is already cached
      if (this.templateCache[templateName]) {
        return this.templateCache[templateName];
      }

      // Load template file
      const templatePath = path.join(__dirname, '../resources/email-templates', `${templateName}.html`);
      const templateSource = await fs.readFile(templatePath, 'utf8');
      
      // Compile template
      const template = Handlebars.compile(templateSource);
      
      // Cache template
      this.templateCache[templateName] = template;
      
      return template;
    } catch (error) {
      logger.error(`Error loading email template ${templateName}:`, error);
      throw new Error(`Failed to load email template: ${error.message}`);
    }
  }

  /**
   * Send email using a template
   * @param {object} options - Email options
   * @param {string} options.to - Recipient email
   * @param {string} options.subject - Email subject
   * @param {string} options.template - Template name
   * @param {object} options.context - Template variables
   * @returns {Promise<object>} - Send result
   */
  async sendWithTemplate(options) {
    try {
      if (!this.emailConfig.enabled) {
        logger.warn('Attempted to send email while email service is disabled');
        return { success: false, message: 'Email service is disabled' };
      }

      const { to, subject, template, context } = options;

      // Load and compile template
      const compiledTemplate = await this._loadTemplate(template);
      const html = compiledTemplate(context);

      // Set up email data
      const mailOptions = {
        from: options.from || this.emailConfig.from,
        to,
        subject,
        html
      };

      // Add CC if provided
      if (options.cc) mailOptions.cc = options.cc;
      
      // Add BCC if provided
      if (options.bcc) mailOptions.bcc = options.bcc;
      
      // Add attachments if provided
      if (options.attachments) mailOptions.attachments = options.attachments;

      // Send email
      const result = await this.transporter.sendMail(mailOptions);
      
      logger.info(`Email sent to ${to}: ${subject}`);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      logger.error('Error sending email:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  /**
   * Send a simple email without template
   * @param {object} options - Email options
   * @param {string} options.to - Recipient email
   * @param {string} options.subject - Email subject
   * @param {string} options.text - Email text content
   * @param {string} options.html - Email HTML content (optional)
   * @returns {Promise<object>} - Send result
   */
  async sendEmail(options) {
    try {
      if (!this.emailConfig.enabled) {
        logger.warn('Attempted to send email while email service is disabled');
        return { success: false, message: 'Email service is disabled' };
      }

      const { to, subject, text, html } = options;

      // Set up email data
      const mailOptions = {
        from: options.from || this.emailConfig.from,
        to,
        subject,
        text
      };

      // Add HTML if provided
      if (html) mailOptions.html = html;
      
      // Add CC if provided
      if (options.cc) mailOptions.cc = options.cc;
      
      // Add BCC if provided
      if (options.bcc) mailOptions.bcc = options.bcc;
      
      // Add attachments if provided
      if (options.attachments) mailOptions.attachments = options.attachments;

      // Send email
      const result = await this.transporter.sendMail(mailOptions);
      
      logger.info(`Email sent to ${to}: ${subject}`);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      logger.error('Error sending email:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  /**
   * Send a welcome email to a new user
   * @param {object} user - User object
   * @returns {Promise<object>} - Send result
   */
  async sendWelcomeEmail(user) {
    try {
      return this.sendWithTemplate({
        to: user.email,
        subject: 'Welcome to Admin Panel',
        template: 'welcome',
        context: {
          name: user.name,
          loginUrl: `${appConfig.app.url}/login`
        }
      });
    } catch (error) {
      logger.error('Error sending welcome email:', error);
      throw error;
    }
  }

  /**
   * Send a password reset email
   * @param {object} user - User object
   * @param {string} resetToken - Password reset token
   * @returns {Promise<object>} - Send result
   */
  async sendPasswordResetEmail(user, resetToken) {
    try {
      const resetUrl = `${appConfig.app.url}/reset-password?token=${resetToken}`;
      
      return this.sendWithTemplate({
        to: user.email,
        subject: 'Reset Your Password',
        template: 'password-reset',
        context: {
          name: user.name,
          resetUrl,
          expiresIn: '1 hour'
        }
      });
    } catch (error) {
      logger.error('Error sending password reset email:', error);
      throw error;
    }
  }

  /**
   * Send order confirmation email
   * @param {object} order - Order object with customer and items
   * @returns {Promise<object>} - Send result
   */
  async sendOrderConfirmationEmail(order) {
    try {
      return this.sendWithTemplate({
        to: order.customer.email,
        subject: `Order Confirmation #${order.order_number}`,
        template: 'order-confirmation',
        context: {
          customerName: order.customer.name,
          orderNumber: order.order_number,
          orderDate: new Date(order.created_at).toLocaleDateString(),
          items: order.items,
          subtotal: order.subtotal,
          tax: order.tax,
          shipping: order.shipping_cost,
          discount: order.discount,
          total: order.total,
          shippingAddress: order.shipping_address,
          paymentMethod: order.payment_method
        }
      });
    } catch (error) {
      logger.error('Error sending order confirmation email:', error);
      throw error;
    }
  }

  /**
   * Verify that the email service is working properly
   * @returns {Promise<boolean>} - Connection verification result
   */
  async verifyConnection() {
    try {
      if (!this.emailConfig.enabled) {
        return false;
      }

      await this.transporter.verify();
      return true;
    } catch (error) {
      logger.error('Email service connection error:', error);
      return false;
    }
  }

  /**
   * Send invoice report email
   * @param {Object} reportData - Report data
   * @returns {Promise<Object>} - Send result
   */
  async sendInvoiceReport(reportData) {
    try {
      const {
        recipients,
        reportType,
        period,
        excelBuffer,
        statistics
      } = reportData;

      const subject = this.generateReportSubject(reportType, period);
      const html = this.generateReportHTML(reportType, period, statistics);

      const attachments = [];
      if (excelBuffer) {
        attachments.push({
          filename: `invoice_report_${reportType}_${period}_${new Date().toISOString().split('T')[0]}.xlsx`,
          content: excelBuffer,
          contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
      }

      return await this.sendEmail({
        to: recipients.join(', '),
        subject,
        html,
        attachments
      });

    } catch (error) {
      logger.error('Failed to send invoice report:', error);
      throw error;
    }
  }

  /**
   * Generate report subject
   * @param {string} reportType - Report type
   * @param {string} period - Report period
   * @returns {string} - Email subject
   */
  generateReportSubject(reportType, period) {
    const periodText = period.charAt(0).toUpperCase() + period.slice(1);
    const date = new Date().toLocaleDateString();
    return `${periodText} Invoice Report - ${date}`;
  }

  /**
   * Generate report HTML content
   * @param {string} reportType - Report type
   * @param {string} period - Report period
   * @param {Object} statistics - Report statistics
   * @returns {string} - HTML content
   */
  generateReportHTML(reportType, period, statistics) {
    const {
      totalInvoices = 0,
      totalRevenue = 0,
      paidInvoices = 0,
      pendingInvoices = 0,
      overdueInvoices = 0,
      pendingAmount = 0
    } = statistics || {};

    const paymentRate = totalInvoices > 0 ? ((paidInvoices / totalInvoices) * 100).toFixed(1) : 0;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Invoice Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #2563eb; padding-bottom: 20px; }
          .header h1 { color: #2563eb; margin: 0; font-size: 28px; }
          .header p { color: #666; margin: 5px 0; font-size: 16px; }
          .stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin: 30px 0; }
          .stat-card { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; text-align: center; }
          .stat-card.revenue { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }
          .stat-card.pending { background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); }
          .stat-card.overdue { background: linear-gradient(135deg, #fa709a 0%, #fee140 100%); }
          .stat-value { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
          .stat-label { font-size: 14px; opacity: 0.9; }
          .summary { background-color: #f8f9fa; padding: 25px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #2563eb; }
          .summary h3 { margin-top: 0; color: #2563eb; font-size: 20px; }
          .summary-item { display: flex; justify-content: space-between; margin: 10px 0; padding: 8px 0; border-bottom: 1px solid #e9ecef; }
          .summary-item:last-child { border-bottom: none; }
          .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; color: #666; font-size: 12px; }
          .highlight { color: #2563eb; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📊 Invoice Report</h1>
            <p>${period.charAt(0).toUpperCase() + period.slice(1)} Report</p>
            <p>${new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}</p>
          </div>

          <div class="stats">
            <div class="stat-card">
              <div class="stat-value">${totalInvoices}</div>
              <div class="stat-label">📄 Total Invoices</div>
            </div>
            <div class="stat-card revenue">
              <div class="stat-value">₹${totalRevenue.toLocaleString('en-IN')}</div>
              <div class="stat-label">💰 Total Revenue</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${paidInvoices}</div>
              <div class="stat-label">✅ Paid Invoices</div>
            </div>
            <div class="stat-card pending">
              <div class="stat-value">${pendingInvoices}</div>
              <div class="stat-label">⏳ Pending Invoices</div>
            </div>
          </div>

          <div class="summary">
            <h3>📈 Summary & Insights</h3>
            <div class="summary-item">
              <span>Payment Success Rate:</span>
              <span class="highlight">${paymentRate}%</span>
            </div>
            <div class="summary-item">
              <span>Overdue Invoices:</span>
              <span class="highlight">${overdueInvoices}</span>
            </div>
            <div class="summary-item">
              <span>Pending Amount:</span>
              <span class="highlight">₹${pendingAmount.toLocaleString('en-IN')}</span>
            </div>
            <div class="summary-item">
              <span>Average Invoice Value:</span>
              <span class="highlight">₹${totalInvoices > 0 ? (totalRevenue / totalInvoices).toLocaleString('en-IN', {maximumFractionDigits: 0}) : 0}</span>
            </div>
            <div class="summary-item">
              <span>Report Generated:</span>
              <span class="highlight">${new Date().toLocaleString('en-IN')}</span>
            </div>
          </div>

          <p style="background-color: #e3f2fd; padding: 15px; border-radius: 6px; margin: 20px 0;">
            📎 <strong>Attachment:</strong> Detailed invoice report is attached as an Excel file with complete transaction data and analysis.
          </p>

          <div class="footer">
            <p>🤖 This is an automated report from your Invoice Management System.</p>
            <p>For questions or support, please contact your system administrator.</p>
            <p style="margin-top: 10px; font-size: 10px; color: #999;">
              Generated by Indikriti Invoice Management System v2.0
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = new EmailService(); 