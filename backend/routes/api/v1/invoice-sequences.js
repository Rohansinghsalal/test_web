/**
 * Invoice Sequence Routes
 * Routes for managing customizable invoice numbering sequences
 */

const express = require('express');
const router = express.Router();
const InvoiceSequenceController = require('../../../controllers/admin/InvoiceSequenceController');
const { authenticateToken, requireRole } = require('../../../middleware/auth');

// Apply authentication middleware to all routes
router.use(authenticateToken);

/**
 * @route GET /api/v1/invoice-sequences
 * @desc Get all invoice sequences for the company
 * @access Private (Admin)
 */
router.get('/', requireRole(['admin', 'super_admin']), InvoiceSequenceController.getSequences);

/**
 * @route GET /api/v1/invoice-sequences/active
 * @desc Get active invoice sequence
 * @access Private (Admin)
 */
router.get('/active', requireRole(['admin', 'super_admin']), InvoiceSequenceController.getActiveSequence);

/**
 * @route GET /api/v1/invoice-sequences/templates
 * @desc Get format templates
 * @access Private (Admin)
 */
router.get('/templates', requireRole(['admin', 'super_admin']), InvoiceSequenceController.getFormatTemplates);

/**
 * @route POST /api/v1/invoice-sequences
 * @desc Create new invoice sequence
 * @access Private (Admin)
 */
router.post('/', requireRole(['admin', 'super_admin']), InvoiceSequenceController.createSequence);

/**
 * @route PUT /api/v1/invoice-sequences/:sequenceId
 * @desc Update invoice sequence
 * @access Private (Admin)
 */
router.put('/:sequenceId', requireRole(['admin', 'super_admin']), InvoiceSequenceController.updateSequence);

/**
 * @route PUT /api/v1/invoice-sequences/:sequenceId/activate
 * @desc Set active sequence
 * @access Private (Admin)
 */
router.put('/:sequenceId/activate', requireRole(['admin', 'super_admin']), InvoiceSequenceController.setActiveSequence);

/**
 * @route PUT /api/v1/invoice-sequences/:sequenceId/reset
 * @desc Reset sequence number
 * @access Private (Admin)
 */
router.put('/:sequenceId/reset', requireRole(['admin', 'super_admin']), InvoiceSequenceController.resetSequence);

/**
 * @route POST /api/v1/invoice-sequences/preview
 * @desc Preview invoice number format
 * @access Private (Admin)
 */
router.post('/preview', requireRole(['admin', 'super_admin']), InvoiceSequenceController.previewInvoiceNumber);

/**
 * @route POST /api/v1/invoice-sequences/validate-format
 * @desc Validate invoice number format
 * @access Private (Admin)
 */
router.post('/validate-format', requireRole(['admin', 'super_admin']), InvoiceSequenceController.validateFormat);

/**
 * @route POST /api/v1/invoice-sequences/manual-number
 * @desc Generate manual invoice number
 * @access Private (Admin)
 */
router.post('/manual-number', requireRole(['admin', 'super_admin']), InvoiceSequenceController.generateManualNumber);

/**
 * @route POST /api/v1/invoice-sequences/validate
 * @desc Validate and repair sequence integrity
 * @access Private (Admin)
 */
router.post('/validate', requireRole(['admin', 'super_admin']), InvoiceSequenceController.validateSequence);

/**
 * @route GET /api/v1/invoice-sequences/health
 * @desc Get sequence health status
 * @access Private (Admin)
 */
router.get('/health', requireRole(['admin', 'super_admin']), InvoiceSequenceController.getSequenceHealth);

module.exports = router;
