/**
 * Invoice Controller
 * Handles invoice management operations
 */

const { Invoice, POSTransaction, POSTransactionItem, Customer, Admin, Company } = require('../../models');
const EnhancedInvoiceService = require('../../services/EnhancedInvoiceService');
const logger = require('../../utils/logger');
const { Op } = require('sequelize');

class InvoiceController {
  /**
   * Get all invoices with filtering and pagination
   */
  static async getInvoices(req, res) {
    try {
      const {
        page = 1,
        limit = 10,
        status,
        customer_id,
        date_from,
        date_to,
        search
      } = req.query;

      const filters = {
        page: parseInt(page),
        limit: parseInt(limit),
        status,
        customerId: customer_id,
        dateFrom: date_from ? new Date(date_from) : null,
        dateTo: date_to ? new Date(date_to) : null,
        search
      };

      const result = await EnhancedInvoiceService.getInvoices(filters);

      res.json({
        success: true,
        data: result.invoices,
        pagination: result.pagination
      });

    } catch (error) {
      logger.error('Error fetching invoices:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch invoices',
        error: error.message
      });
    }
  }

  /**
   * Get invoice statistics
   */
  static async getInvoiceStats(req, res) {
    try {
      const { period = 'month' } = req.query;
      
      // Calculate date range based on period
      const now = new Date();
      let startDate;
      
      switch (period) {
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      // Get invoice statistics
      const totalInvoices = await Invoice.count({
        where: {
          created_at: {
            [Op.gte]: startDate
          }
        }
      });

      const paidInvoices = await Invoice.count({
        where: {
          status: 'paid',
          created_at: {
            [Op.gte]: startDate
          }
        }
      });

      const pendingInvoices = await Invoice.count({
        where: {
          status: {
            [Op.in]: ['draft', 'sent']
          },
          created_at: {
            [Op.gte]: startDate
          }
        }
      });

      const overdueInvoices = await Invoice.count({
        where: {
          status: 'overdue',
          created_at: {
            [Op.gte]: startDate
          }
        }
      });

      // Calculate total revenue
      const revenueResult = await Invoice.findAll({
        attributes: [
          [require('sequelize').fn('SUM', require('sequelize').col('total_amount')), 'total_revenue']
        ],
        where: {
          status: 'paid',
          created_at: {
            [Op.gte]: startDate
          }
        },
        raw: true
      });

      const totalRevenue = parseFloat(revenueResult[0]?.total_revenue || 0);

      // Calculate pending amount
      const pendingResult = await Invoice.findAll({
        attributes: [
          [require('sequelize').fn('SUM', require('sequelize').col('total_amount')), 'pending_amount']
        ],
        where: {
          status: {
            [Op.in]: ['draft', 'sent', 'overdue']
          },
          created_at: {
            [Op.gte]: startDate
          }
        },
        raw: true
      });

      const pendingAmount = parseFloat(pendingResult[0]?.pending_amount || 0);

      // Get recent invoices
      const recentInvoices = await Invoice.findAll({
        limit: 5,
        order: [['created_at', 'DESC']]
      });

      res.json({
        success: true,
        data: {
          period,
          total_invoices: totalInvoices,
          paid_invoices: paidInvoices,
          pending_invoices: pendingInvoices,
          overdue_invoices: overdueInvoices,
          total_revenue: totalRevenue,
          pending_amount: pendingAmount,
          payment_rate: totalInvoices > 0 ? ((paidInvoices / totalInvoices) * 100).toFixed(1) : 0,
          recent_invoices: recentInvoices
        }
      });

    } catch (error) {
      logger.error('Error fetching invoice stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch invoice statistics',
        error: error.message
      });
    }
  }

  /**
   * Get single invoice by ID
   */
  static async getInvoiceById(req, res) {
    try {
      const { id: invoiceId } = req.params;

      // Fetch invoice with basic data (avoiding problematic includes)
      const invoice = await Invoice.findByPk(invoiceId);

      // Fetch related data separately if needed
      let transactionItems = [];
      if (invoice && invoice.transaction_id) {
        try {
          const transaction = await POSTransaction.findByPk(invoice.transaction_id);
          if (transaction) {
            transactionItems = await POSTransactionItem.findAll({
              where: { transaction_id: transaction.id }
            });
            // Add transaction items to invoice object for compatibility
            invoice.dataValues.transaction = {
              ...transaction.dataValues,
              items: transactionItems
            };
          }
        } catch (error) {
          logger.warn('Could not fetch transaction items:', error.message);
        }
      }

      if (!invoice) {
        return res.status(404).json({
          success: false,
          message: 'Invoice not found'
        });
      }

      res.json({
        success: true,
        data: invoice
      });

    } catch (error) {
      logger.error('Error fetching invoice:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch invoice',
        error: error.message
      });
    }
  }

  /**
   * Update invoice status
   */
  static async updateInvoiceStatus(req, res) {
    try {
      const { invoiceId } = req.params;
      const { status } = req.body;

      const validStatuses = ['draft', 'sent', 'paid', 'overdue', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid invoice status'
        });
      }

      const invoice = await EnhancedInvoiceService.updateInvoiceStatus(invoiceId, status);

      res.json({
        success: true,
        message: 'Invoice status updated successfully',
        data: invoice
      });

    } catch (error) {
      logger.error('Error updating invoice status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update invoice status',
        error: error.message
      });
    }
  }

  /**
   * Generate invoice for transaction
   */
  static async generateInvoice(req, res) {
    try {
      const { transactionId } = req.params;
      const { due_date, terms } = req.body;

      const invoice = await EnhancedInvoiceService.generateInvoiceForTransaction(
        transactionId,
        {
          dueDate: due_date ? new Date(due_date) : undefined,
          terms,
          created_by: req.user?.id || 1
        }
      );

      res.status(201).json({
        success: true,
        message: 'Invoice generated successfully',
        data: invoice
      });

    } catch (error) {
      logger.error('Error generating invoice:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate invoice',
        error: error.message
      });
    }
  }

  /**
   * Delete invoice (soft delete)
   */
  static async deleteInvoice(req, res) {
    try {
      const { invoiceId } = req.params;

      const invoice = await Invoice.findByPk(invoiceId);
      if (!invoice) {
        return res.status(404).json({
          success: false,
          message: 'Invoice not found'
        });
      }

      // Only allow deletion of draft invoices
      if (invoice.status !== 'draft') {
        return res.status(400).json({
          success: false,
          message: 'Only draft invoices can be deleted'
        });
      }

      await invoice.update({ status: 'cancelled' });

      res.json({
        success: true,
        message: 'Invoice cancelled successfully'
      });

    } catch (error) {
      logger.error('Error deleting invoice:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete invoice',
        error: error.message
      });
    }
  }

  /**
   * Send invoice via email
   */
  static async sendInvoiceEmail(req, res) {
    try {
      const { to, cc, subject, message, invoice_ids } = req.body;

      // Validate input
      if (!to || !subject || !message || !invoice_ids || invoice_ids.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: to, subject, message, invoice_ids'
        });
      }

      // Get invoice details
      const invoices = await Invoice.findAll({
        where: {
          id: {
            [Op.in]: invoice_ids
          }
        },
        include: [
          {
            model: POSTransaction,
            as: 'transaction',
            include: [
              {
                model: POSTransactionItem,
                as: 'items'
              }
            ]
          }
        ]
      });

      if (invoices.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No invoices found with the provided IDs'
        });
      }

      // Import email service
      const EmailService = require('../../services/EmailService');

      // Prepare email data
      const emailData = {
        to,
        cc: cc || undefined,
        subject,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Invoice${invoices.length > 1 ? 's' : ''} from Your Company</h2>
            <div style="background-color: #f9f9f9; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <p style="margin: 0; white-space: pre-line;">${message}</p>
            </div>
            <div style="margin: 20px 0;">
              <h3 style="color: #333;">Invoice Details:</h3>
              ${invoices.map(invoice => `
                <div style="border: 1px solid #ddd; padding: 15px; margin: 10px 0; border-radius: 5px;">
                  <p><strong>Invoice Number:</strong> ${invoice.invoice_number}</p>
                  <p><strong>Customer:</strong> ${invoice.customer_name}</p>
                  <p><strong>Amount:</strong> ₹${parseFloat(invoice.total_amount).toFixed(2)}</p>
                  <p><strong>Date:</strong> ${new Date(invoice.created_at).toLocaleDateString()}</p>
                  <p><strong>Status:</strong> ${invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}</p>
                </div>
              `).join('')}
            </div>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px;">
              <p>This email was sent automatically from your invoice management system.</p>
            </div>
          </div>
        `,
        attachments: []
      };

      // Generate PDF attachments for each invoice
      const InvoiceExportController = require('./InvoiceExportController');

      for (const invoice of invoices) {
        try {
          // Generate PDF buffer for attachment
          const pdfBuffer = await InvoiceExportController.generateInvoicePDFBuffer(invoice.id);

          emailData.attachments.push({
            filename: `Invoice_${invoice.invoice_number}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf'
          });
        } catch (pdfError) {
          logger.error(`Error generating PDF for invoice ${invoice.id}:`, pdfError);
          // Continue with other invoices even if one PDF fails
        }
      }

      // Send email
      await EmailService.sendEmail(emailData);

      logger.info(`Invoice email sent successfully to ${to} for invoices: ${invoice_ids.join(', ')}`);

      res.json({
        success: true,
        message: `Email sent successfully to ${to}`,
        data: {
          recipient: to,
          cc: cc || null,
          subject,
          invoice_count: invoices.length,
          invoice_numbers: invoices.map(inv => inv.invoice_number)
        }
      });

    } catch (error) {
      logger.error('Error sending invoice email:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to send invoice email',
        error: error.message
      });
    }
  }
}

module.exports = InvoiceController;
