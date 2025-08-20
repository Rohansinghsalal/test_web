/**
 * Enhanced Invoice Service
 * Handles automatic invoice generation for POS transactions with demo numbering
 */

const { Invoice, POSTransaction, POSTransactionItem, InvoiceSequence, Customer, Company, Admin } = require('../models');
const { sequelize } = require('../database/connection');
const logger = require('../utils/logger');
const { getIO } = require('../utils/socket');

class EnhancedInvoiceService {
  /**
   * Automatically generate invoice for POS transaction
   * @param {number} transactionId - POS transaction ID
   * @param {Object} options - Additional options
   * @returns {Promise<Invoice>} - Generated invoice
   */
  static async generateInvoiceForTransaction(transactionId, options = {}) {
    const transaction = await sequelize.transaction();
    
    try {
      // Get POS transaction with all related data
      const posTransaction = await POSTransaction.findByPk(transactionId, {
        include: [
          {
            model: POSTransactionItem,
            as: 'items'
          },
          {
            model: Customer,
            as: 'customer',
            required: false
          },
          {
            model: Admin,
            as: 'cashier',
            required: false
          },
          {
            model: Company,
            as: 'company',
            required: false
          }
        ],
        transaction
      });

      if (!posTransaction) {
        throw new Error('POS transaction not found');
      }

      // Check if invoice already exists
      const existingInvoice = await Invoice.findOne({
        where: { transaction_id: transactionId },
        transaction
      });

      if (existingInvoice) {
        logger.warn(`Invoice already exists for transaction ${transactionId}`);
        await transaction.rollback();
        return existingInvoice;
      }

      // Generate invoice number with enhanced error handling
      let invoiceNumber;
      let invoiceCreationAttempts = 0;
      const maxInvoiceAttempts = 3;

      while (invoiceCreationAttempts < maxInvoiceAttempts) {
        try {
          invoiceCreationAttempts++;

          // Generate invoice number
          invoiceNumber = await InvoiceSequence.generateNextNumber(
            posTransaction.company_id
          );

          // Calculate total including delivery charge
          const subtotal = parseFloat(posTransaction.subtotal);
          const taxAmount = parseFloat(posTransaction.tax_amount);
          const discountAmount = parseFloat(posTransaction.discount_amount);
          const deliveryCharge = parseFloat(posTransaction.delivery_charge || 0);
          const totalAmount = subtotal + taxAmount - discountAmount + deliveryCharge;

          // Create invoice with the generated number
          const invoice = await Invoice.create({
            invoice_number: invoiceNumber,
            transaction_id: transactionId,
            customer_id: posTransaction.customer_id,
            customer_name: posTransaction.customer_name || 'Walk-in Customer',
            customer_email: posTransaction.customer_email,
            customer_phone: posTransaction.customer_phone,
            billing_address: posTransaction.delivery_address || null,
            subtotal: subtotal,
            tax_amount: taxAmount,
            discount_amount: discountAmount,
            delivery_charge: deliveryCharge,
            total_amount: totalAmount,
            status: 'draft',
        due_date: options.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        notes: this.generateInvoiceNotes(posTransaction),
        terms: options.terms || 'Payment due within 30 days',
        company_id: posTransaction.company_id || 1, // Default company
        created_by: posTransaction.cashier_id || options.created_by || 1
          }, { transaction });

          // Update POS transaction to mark invoice as generated
          await posTransaction.update({
            payment_status: 'paid' // Assuming POS transactions are paid immediately
          }, { transaction });

          // If we reach here, invoice creation was successful
          break;

        } catch (invoiceError) {
          if (invoiceError.message.includes('duplicate') ||
              invoiceError.message.includes('already exists') ||
              invoiceError.name === 'SequelizeUniqueConstraintError') {

            logger.warn(`Invoice creation attempt ${invoiceCreationAttempts} failed due to duplicate number: ${invoiceNumber}`);

            if (invoiceCreationAttempts >= maxInvoiceAttempts) {
              throw new Error(`Failed to create invoice after ${maxInvoiceAttempts} attempts due to duplicate numbers`);
            }

            // Wait before retrying
            await new Promise(resolve => setTimeout(resolve, Math.random() * 100));
          } else {
            throw invoiceError;
          }
        }
      }

      await transaction.commit();

      // Emit socket event for real-time updates
      try {
        const io = getIO();
        io.emit('invoice-generated', {
          invoice_id: invoice.id,
          invoice_number: invoiceNumber,
          transaction_id: transactionId,
          customer_name: invoice.customer_name,
          total_amount: invoice.total_amount,
          status: invoice.status,
          created_at: invoice.created_at
        });
      } catch (socketError) {
        logger.warn('Failed to emit invoice-generated event:', socketError);
      }

      logger.info(`Invoice ${invoiceNumber} generated for POS transaction ${transactionId}`);
      return invoice;

    } catch (error) {
      await transaction.rollback();
      logger.error('Failed to generate invoice for transaction:', error);
      throw error;
    }
  }

  /**
   * Generate invoice notes based on transaction details
   * @param {POSTransaction} posTransaction - POS transaction
   * @returns {string} - Generated notes
   */
  static generateInvoiceNotes(posTransaction) {
    const notes = [];
    
    notes.push(`POS Transaction: ${posTransaction.transaction_number}`);
    
    if (posTransaction.is_home_delivery) {
      notes.push('Home Delivery Order');
      if (posTransaction.delivery_date) {
        notes.push(`Delivery Date: ${new Date(posTransaction.delivery_date).toLocaleDateString()}`);
      }
      if (posTransaction.delivery_time) {
        notes.push(`Delivery Time: ${posTransaction.delivery_time}`);
      }
      if (posTransaction.delivery_charge > 0) {
        notes.push(`Delivery Charge: ₹${posTransaction.delivery_charge}`);
      }
    }
    
    if (posTransaction.notes) {
      notes.push(`Transaction Notes: ${posTransaction.notes}`);
    }
    
    return notes.join('\n');
  }

  /**
   * Bulk generate invoices for multiple transactions
   * @param {Array<number>} transactionIds - Array of transaction IDs
   * @param {Object} options - Additional options
   * @returns {Promise<Array>} - Generated invoices
   */
  static async bulkGenerateInvoices(transactionIds, options = {}) {
    const results = [];
    
    for (const transactionId of transactionIds) {
      try {
        const invoice = await this.generateInvoiceForTransaction(transactionId, options);
        results.push({ transactionId, invoice, success: true });
      } catch (error) {
        logger.error(`Failed to generate invoice for transaction ${transactionId}:`, error);
        results.push({ transactionId, error: error.message, success: false });
      }
    }
    
    return results;
  }

  /**
   * Get invoice by transaction ID
   * @param {number} transactionId - POS transaction ID
   * @returns {Promise<Invoice|null>} - Invoice or null
   */
  static async getInvoiceByTransactionId(transactionId) {
    return await Invoice.findOne({
      where: { transaction_id: transactionId },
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
        },
        {
          model: Customer,
          as: 'customer',
          required: false
        }
      ]
    });
  }

  /**
   * Update invoice status
   * @param {number} invoiceId - Invoice ID
   * @param {string} status - New status
   * @param {Object} options - Additional options
   * @returns {Promise<Invoice>} - Updated invoice
   */
  static async updateInvoiceStatus(invoiceId, status, options = {}) {
    const invoice = await Invoice.findByPk(invoiceId);
    
    if (!invoice) {
      throw new Error('Invoice not found');
    }

    const updateData = { status };
    
    if (status === 'paid' && !invoice.paid_date) {
      updateData.paid_date = new Date();
    }

    const updatedInvoice = await invoice.update(updateData);

    // Emit socket event for real-time updates
    try {
      const io = getIO();
      io.emit('invoice-status-updated', {
        invoice_id: updatedInvoice.id,
        invoice_number: updatedInvoice.invoice_number,
        status: updatedInvoice.status,
        customer_name: updatedInvoice.customer_name,
        total_amount: updatedInvoice.total_amount,
        paid_date: updatedInvoice.paid_date,
        updated_at: updatedInvoice.updated_at
      });

      // Special event for payment received
      if (status === 'paid') {
        io.emit('invoice-payment-received', {
          invoice_id: updatedInvoice.id,
          invoice_number: updatedInvoice.invoice_number,
          customer_name: updatedInvoice.customer_name,
          total_amount: updatedInvoice.total_amount,
          paid_date: updatedInvoice.paid_date
        });
      }
    } catch (socketError) {
      logger.warn('Failed to emit invoice status update event:', socketError);
    }

    return updatedInvoice;
  }

  /**
   * Get invoices with filters
   * @param {Object} filters - Filter options
   * @returns {Promise<Object>} - Paginated invoices
   */
  static async getInvoices(filters = {}) {
    const {
      page = 1,
      limit = 20,
      status,
      customerId,
      companyId,
      dateFrom,
      dateTo,
      search
    } = filters;

    const offset = (page - 1) * limit;
    const where = {};

    if (status) where.status = status;
    if (customerId) where.customer_id = customerId;
    if (companyId) where.company_id = companyId;

    if (dateFrom || dateTo) {
      where.created_at = {};
      if (dateFrom) where.created_at[require('sequelize').Op.gte] = dateFrom;
      if (dateTo) where.created_at[require('sequelize').Op.lte] = dateTo;
    }

    if (search) {
      where[require('sequelize').Op.or] = [
        { invoice_number: { [require('sequelize').Op.like]: `%${search}%` } },
        { customer_name: { [require('sequelize').Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows } = await Invoice.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']]
    });

    return {
      invoices: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  /**
   * Setup demo invoice sequence for company
   * @param {number|null} companyId - Company ID
   * @returns {Promise<InvoiceSequence>} - Created sequence
   */
  static async setupDemoSequence(companyId = null) {
    // Check if demo sequence already exists
    const existingSequence = await InvoiceSequence.findOne({
      where: {
        company_id: companyId,
        sequence_type: 'demo',
        is_active: true
      }
    });

    if (existingSequence) {
      return existingSequence;
    }

    return await InvoiceSequence.createDemoSequence(companyId);
  }
}

module.exports = EnhancedInvoiceService;
