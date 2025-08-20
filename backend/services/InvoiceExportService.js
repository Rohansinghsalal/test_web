/**
 * Invoice Export Service
 * Handles PDF and Excel export functionality for invoices
 */

const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const { Invoice, POSTransaction, POSTransactionItem, Customer, Company } = require('../models');
const logger = require('../utils/logger');

class InvoiceExportService {
  /**
   * Generate PDF for a single invoice
   * @param {number} invoiceId - Invoice ID
   * @returns {Promise<Buffer>} - PDF buffer
   */
  static async generateInvoicePDF(invoiceId) {
    try {
      // Fetch invoice with basic data (avoiding problematic includes for now)
      const invoice = await Invoice.findByPk(invoiceId);

      // Fetch related transaction data separately if needed
      let transactionItems = [];
      if (invoice && invoice.transaction_id) {
        try {
          const transaction = await POSTransaction.findByPk(invoice.transaction_id);
          if (transaction) {
            transactionItems = await POSTransactionItem.findAll({
              where: { transaction_id: transaction.id }
            });
          }
        } catch (error) {
          logger.warn('Could not fetch transaction items:', error.message);
        }
      }

      if (!invoice) {
        throw new Error('Invoice not found');
      }

      return await this.createPDFDocument(invoice);

    } catch (error) {
      logger.error('Error generating invoice PDF:', error);
      throw error;
    }
  }

  /**
   * Generate Excel for multiple invoices
   * @param {Array} invoiceIds - Array of invoice IDs
   * @returns {Promise<Buffer>} - Excel buffer
   */
  static async generateInvoicesExcel(invoiceIds) {
    try {
      // Fetch invoices with basic data (avoiding problematic includes)
      const invoices = await Invoice.findAll({
        where: { id: invoiceIds },
        order: [['created_at', 'DESC']]
      });

      return await this.createExcelWorkbook(invoices);

    } catch (error) {
      logger.error('Error generating invoices Excel:', error);
      throw error;
    }
  }

  /**
   * Create PDF document for invoice
   * @param {Object} invoice - Invoice data
   * @returns {Promise<Buffer>} - PDF buffer
   */
  static async createPDFDocument(invoice) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50 });
        const buffers = [];

        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          resolve(pdfData);
        });

        // Header
        doc.fontSize(20).text('INVOICE', 50, 50);
        doc.fontSize(12).text(`Invoice Number: ${invoice.invoice_number}`, 50, 80);
        doc.text(`Date: ${new Date(invoice.created_at).toLocaleDateString()}`, 50, 95);
        doc.text(`Due Date: ${invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : 'N/A'}`, 50, 110);

        // Company Information (if available)
        if (invoice.company) {
          doc.fontSize(14).text('From:', 50, 140);
          doc.fontSize(12).text(invoice.company.name || 'Your Company', 50, 160);
          doc.text(invoice.company.address || 'Company Address', 50, 175);
          doc.text(`Phone: ${invoice.company.phone || 'N/A'}`, 50, 190);
          doc.text(`Email: ${invoice.company.email || 'N/A'}`, 50, 205);
        }

        // Customer Information
        doc.fontSize(14).text('Bill To:', 300, 140);
        doc.fontSize(12).text(invoice.customer_name || 'Walk-in Customer', 300, 160);
        if (invoice.customer_phone) {
          doc.text(`Phone: ${invoice.customer_phone}`, 300, 175);
        }
        if (invoice.customer_email) {
          doc.text(`Email: ${invoice.customer_email}`, 300, 190);
        }
        if (invoice.billing_address) {
          doc.text(`Address: ${invoice.billing_address}`, 300, 205);
        }

        // Items table
        let yPosition = 250;
        doc.fontSize(14).text('Items:', 50, yPosition);
        yPosition += 20;

        // Table headers
        doc.fontSize(10);
        doc.text('Item', 50, yPosition);
        doc.text('Qty', 200, yPosition);
        doc.text('Price', 250, yPosition);
        doc.text('Total', 300, yPosition);
        yPosition += 15;

        // Draw line under headers
        doc.moveTo(50, yPosition).lineTo(350, yPosition).stroke();
        yPosition += 10;

        // Items
        if (invoice.transaction && invoice.transaction.items) {
          invoice.transaction.items.forEach(item => {
            doc.text(item.product_name || 'Product', 50, yPosition);
            doc.text(item.quantity.toString(), 200, yPosition);
            doc.text(`₹${parseFloat(item.unit_price).toFixed(2)}`, 250, yPosition);
            doc.text(`₹${parseFloat(item.line_total).toFixed(2)}`, 300, yPosition);
            yPosition += 15;
          });
        }

        // Totals
        yPosition += 20;
        doc.moveTo(200, yPosition).lineTo(350, yPosition).stroke();
        yPosition += 10;

        doc.fontSize(12);
        doc.text(`Subtotal: ₹${parseFloat(invoice.subtotal).toFixed(2)}`, 200, yPosition);
        yPosition += 15;

        if (invoice.tax_amount > 0) {
          doc.text(`Tax: ₹${parseFloat(invoice.tax_amount).toFixed(2)}`, 200, yPosition);
          yPosition += 15;
        }

        if (invoice.discount_amount > 0) {
          doc.text(`Discount: -₹${parseFloat(invoice.discount_amount).toFixed(2)}`, 200, yPosition);
          yPosition += 15;
        }

        if (invoice.delivery_charge > 0) {
          doc.text(`Delivery: ₹${parseFloat(invoice.delivery_charge).toFixed(2)}`, 200, yPosition);
          yPosition += 15;
        }

        doc.fontSize(14);
        doc.text(`Total: ₹${parseFloat(invoice.total_amount).toFixed(2)}`, 200, yPosition);

        // Status
        yPosition += 30;
        doc.fontSize(12);
        doc.text(`Status: ${invoice.status.toUpperCase()}`, 50, yPosition);

        // Notes
        if (invoice.notes) {
          yPosition += 30;
          doc.text('Notes:', 50, yPosition);
          yPosition += 15;
          doc.text(invoice.notes, 50, yPosition, { width: 500 });
        }

        // Terms
        if (invoice.terms) {
          yPosition += 50;
          doc.text('Terms & Conditions:', 50, yPosition);
          yPosition += 15;
          doc.text(invoice.terms, 50, yPosition, { width: 500 });
        }

        doc.end();

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Create Excel workbook for invoices
   * @param {Array} invoices - Array of invoice data
   * @returns {Promise<Buffer>} - Excel buffer
   */
  static async createExcelWorkbook(invoices) {
    try {
      const workbook = new ExcelJS.Workbook();
      
      // Summary sheet
      const summarySheet = workbook.addWorksheet('Invoice Summary');
      
      // Headers
      summarySheet.columns = [
        { header: 'Invoice Number', key: 'invoice_number', width: 20 },
        { header: 'Date', key: 'date', width: 15 },
        { header: 'Customer', key: 'customer', width: 25 },
        { header: 'Status', key: 'status', width: 12 },
        { header: 'Subtotal', key: 'subtotal', width: 15 },
        { header: 'Tax', key: 'tax', width: 12 },
        { header: 'Discount', key: 'discount', width: 12 },
        { header: 'Delivery', key: 'delivery', width: 12 },
        { header: 'Total', key: 'total', width: 15 }
      ];

      // Style headers
      summarySheet.getRow(1).font = { bold: true };
      summarySheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // Add data
      invoices.forEach(invoice => {
        summarySheet.addRow({
          invoice_number: invoice.invoice_number,
          date: new Date(invoice.created_at).toLocaleDateString(),
          customer: invoice.customer_name || 'Walk-in Customer',
          status: invoice.status.toUpperCase(),
          subtotal: parseFloat(invoice.subtotal),
          tax: parseFloat(invoice.tax_amount),
          discount: parseFloat(invoice.discount_amount),
          delivery: parseFloat(invoice.delivery_charge || 0),
          total: parseFloat(invoice.total_amount)
        });
      });

      // Add totals row
      const totalRow = summarySheet.addRow({
        invoice_number: 'TOTAL',
        subtotal: { formula: `SUM(E2:E${invoices.length + 1})` },
        tax: { formula: `SUM(F2:F${invoices.length + 1})` },
        discount: { formula: `SUM(G2:G${invoices.length + 1})` },
        delivery: { formula: `SUM(H2:H${invoices.length + 1})` },
        total: { formula: `SUM(I2:I${invoices.length + 1})` }
      });
      totalRow.font = { bold: true };

      // Detailed items sheet
      const itemsSheet = workbook.addWorksheet('Invoice Items');
      
      itemsSheet.columns = [
        { header: 'Invoice Number', key: 'invoice_number', width: 20 },
        { header: 'Product Name', key: 'product_name', width: 30 },
        { header: 'SKU', key: 'sku', width: 15 },
        { header: 'Quantity', key: 'quantity', width: 12 },
        { header: 'Unit Price', key: 'unit_price', width: 15 },
        { header: 'Discount', key: 'discount', width: 12 },
        { header: 'Line Total', key: 'line_total', width: 15 }
      ];

      // Style headers
      itemsSheet.getRow(1).font = { bold: true };
      itemsSheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // Add item data
      invoices.forEach(invoice => {
        if (invoice.transaction && invoice.transaction.items) {
          invoice.transaction.items.forEach(item => {
            itemsSheet.addRow({
              invoice_number: invoice.invoice_number,
              product_name: item.product_name,
              sku: item.product_sku,
              quantity: item.quantity,
              unit_price: parseFloat(item.unit_price),
              discount: parseFloat(item.discount_amount || 0),
              line_total: parseFloat(item.line_total)
            });
          });
        }
      });

      return await workbook.xlsx.writeBuffer();

    } catch (error) {
      logger.error('Error creating Excel workbook:', error);
      throw error;
    }
  }

  /**
   * Generate filename for export
   * @param {string} type - Export type (pdf/excel)
   * @param {string} prefix - Filename prefix
   * @returns {string} - Generated filename
   */
  static generateFilename(type, prefix = 'invoice') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const extension = type === 'pdf' ? 'pdf' : 'xlsx';
    return `${prefix}_${timestamp}.${extension}`;
  }
}

module.exports = InvoiceExportService;
