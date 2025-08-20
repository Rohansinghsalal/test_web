/**
 * Invoice API Routes
 * Handles invoice generation, management, and PDF export
 */
const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticateToken } = require('../../../middleware/auth');
const InvoiceController = require('../../../controllers/invoice/InvoiceController');
const InvoiceExportController = require('../../../controllers/invoice/InvoiceExportController');

// Validation middleware
const validateInvoiceCreation = [
  body('due_date')
    .optional()
    .isISO8601()
    .withMessage('Valid due date is required (YYYY-MM-DD format)'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes must be less than 1000 characters'),
  body('terms')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Terms must be less than 1000 characters')
];

const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

const validateIdParam = [
  param('id').isInt({ min: 1 }).withMessage('Valid ID is required')
];

const validateTransactionIdParam = [
  param('transaction_id').isInt({ min: 1 }).withMessage('Valid transaction ID is required')
];

const validateOrderIdParam = [
  param('order_id').isInt({ min: 1 }).withMessage('Valid order ID is required')
];

// Invoice Routes (temporarily removing auth for testing)
router.get('/', validatePagination, InvoiceController.getInvoices);
router.get('/stats', InvoiceController.getInvoiceStats);
router.get('/:id', validateIdParam, InvoiceController.getInvoiceById);

// Create invoices (temporarily removing auth for testing)
router.post('/generate/:transactionId', validateInvoiceCreation, InvoiceController.generateInvoice);

// Invoice status updates
router.put('/:invoiceId/status', validateIdParam, [
  body('status')
    .isIn(['draft', 'sent', 'paid', 'overdue', 'cancelled'])
    .withMessage('Valid status is required')
], InvoiceController.updateInvoiceStatus);

// Delete invoice
router.delete('/:invoiceId', validateIdParam, InvoiceController.deleteInvoice);

// Export routes
router.get('/export/options', InvoiceExportController.getExportOptions);
router.get('/export/:invoiceId/pdf', InvoiceExportController.exportInvoicePDF);
router.get('/export/:invoiceId/preview', InvoiceExportController.previewInvoicePDF);
router.post('/export/excel', InvoiceExportController.exportInvoicesExcel);
router.get('/export/date-range', InvoiceExportController.exportInvoicesByDateRange);

// Email routes
router.post('/send-email', [
  body('to').isEmail().withMessage('Valid email address is required'),
  body('subject').notEmpty().withMessage('Subject is required'),
  body('message').notEmpty().withMessage('Message is required'),
  body('invoice_ids').isArray({ min: 1 }).withMessage('At least one invoice ID is required'),
  body('cc').optional().isEmail().withMessage('CC must be a valid email address')
], InvoiceController.sendInvoiceEmail);

module.exports = router;
