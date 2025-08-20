/**
 * Invoice Export Controller
 * Handles invoice export operations (PDF, Excel)
 */

const InvoiceExportService = require('../../services/InvoiceExportService');
const logger = require('../../utils/logger');

class InvoiceExportController {
  /**
   * Export single invoice as PDF
   */
  static async exportInvoicePDF(req, res) {
    try {
      const { invoiceId } = req.params;

      if (!invoiceId) {
        return res.status(400).json({
          success: false,
          message: 'Invoice ID is required'
        });
      }

      const pdfBuffer = await InvoiceExportService.generateInvoicePDF(invoiceId);
      const filename = InvoiceExportService.generateFilename('pdf', `invoice_${invoiceId}`);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', pdfBuffer.length);
      
      res.send(pdfBuffer);

    } catch (error) {
      logger.error('Error exporting invoice PDF:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to export invoice as PDF',
        error: error.message
      });
    }
  }

  /**
   * Export multiple invoices as Excel
   */
  static async exportInvoicesExcel(req, res) {
    try {
      const { invoice_ids } = req.body;

      if (!invoice_ids || !Array.isArray(invoice_ids) || invoice_ids.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Invoice IDs array is required'
        });
      }

      const excelBuffer = await InvoiceExportService.generateInvoicesExcel(invoice_ids);
      const filename = InvoiceExportService.generateFilename('excel', 'invoices_export');

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', excelBuffer.length);
      
      res.send(excelBuffer);

    } catch (error) {
      logger.error('Error exporting invoices Excel:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to export invoices as Excel',
        error: error.message
      });
    }
  }

  /**
   * Export all invoices within date range as Excel
   */
  static async exportInvoicesByDateRange(req, res) {
    try {
      const { start_date, end_date, status } = req.query;

      if (!start_date || !end_date) {
        return res.status(400).json({
          success: false,
          message: 'Start date and end date are required'
        });
      }

      // Build where clause
      const where = {
        created_at: {
          [require('sequelize').Op.between]: [new Date(start_date), new Date(end_date)]
        }
      };

      if (status) {
        where.status = status;
      }

      // Get invoice IDs
      const { Invoice } = require('../../models');
      const invoices = await Invoice.findAll({
        where,
        attributes: ['id'],
        order: [['created_at', 'DESC']]
      });

      const invoiceIds = invoices.map(invoice => invoice.id);

      if (invoiceIds.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No invoices found for the specified date range'
        });
      }

      const excelBuffer = await InvoiceExportService.generateInvoicesExcel(invoiceIds);
      const filename = InvoiceExportService.generateFilename('excel', `invoices_${start_date}_to_${end_date}`);

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', excelBuffer.length);
      
      res.send(excelBuffer);

    } catch (error) {
      logger.error('Error exporting invoices by date range:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to export invoices by date range',
        error: error.message
      });
    }
  }

  /**
   * Preview invoice PDF (display in browser)
   */
  static async previewInvoicePDF(req, res) {
    try {
      const { invoiceId } = req.params;

      if (!invoiceId) {
        return res.status(400).json({
          success: false,
          message: 'Invoice ID is required'
        });
      }

      const pdfBuffer = await InvoiceExportService.generateInvoicePDF(invoiceId);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline'); // Display in browser instead of download
      res.setHeader('Content-Length', pdfBuffer.length);
      
      res.send(pdfBuffer);

    } catch (error) {
      logger.error('Error previewing invoice PDF:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to preview invoice PDF',
        error: error.message
      });
    }
  }

  /**
   * Get export options and statistics
   */
  static async getExportOptions(req, res) {
    try {
      const { Invoice } = require('../../models');
      const { Op } = require('sequelize');

      // Get invoice counts by status
      const statusCounts = await Invoice.findAll({
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']
        ],
        group: ['status'],
        raw: true
      });

      // Get date range of invoices
      const dateRange = await Invoice.findAll({
        attributes: [
          [require('sequelize').fn('MIN', require('sequelize').col('created_at')), 'earliest'],
          [require('sequelize').fn('MAX', require('sequelize').col('created_at')), 'latest']
        ],
        raw: true
      });

      // Get total invoice count
      const totalInvoices = await Invoice.count();

      res.json({
        success: true,
        data: {
          total_invoices: totalInvoices,
          status_counts: statusCounts,
          date_range: {
            earliest: dateRange[0]?.earliest,
            latest: dateRange[0]?.latest
          },
          export_formats: ['pdf', 'excel'],
          max_export_limit: 1000 // Limit for performance
        }
      });

    } catch (error) {
      logger.error('Error getting export options:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get export options',
        error: error.message
      });
    }
  }

  /**
   * Generate invoice PDF buffer for email attachments
   */
  static async generateInvoicePDFBuffer(invoiceId) {
    try {
      if (!invoiceId) {
        throw new Error('Invoice ID is required');
      }

      const pdfBuffer = await InvoiceExportService.generateInvoicePDF(invoiceId);
      return pdfBuffer;

    } catch (error) {
      logger.error('Error generating invoice PDF buffer:', error);
      throw error;
    }
  }
}

module.exports = InvoiceExportController;
