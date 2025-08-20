/**
 * Email Report Routes
 * Routes for managing automated email reports
 */

const express = require('express');
const router = express.Router();
const EmailReportController = require('../../../controllers/admin/EmailReportController');
const { body } = require('express-validator');

// Temporarily removing authentication for testing

/**
 * @route GET /api/v1/email-reports/status
 * @desc Get email report configuration and status
 * @access Public (for testing)
 */
router.get('/status', EmailReportController.getReportStatus);

/**
 * @route POST /api/v1/email-reports/trigger
 * @desc Trigger manual report
 * @access Public (for testing)
 */
router.post('/trigger', [
  body('period')
    .isIn(['weekly', 'monthly', 'yearly'])
    .withMessage('Period must be weekly, monthly, or yearly')
], EmailReportController.triggerManualReport);

/**
 * @route POST /api/v1/email-reports/test
 * @desc Test email configuration
 * @access Public (for testing)
 */
router.post('/test', [
  body('test_email')
    .isEmail()
    .withMessage('Valid test email is required')
], EmailReportController.testEmailConfiguration);

/**
 * @route PUT /api/v1/email-reports/recipients
 * @desc Update email recipients
 * @access Public (for testing)
 */
router.put('/recipients', [
  body('business_owner_email')
    .optional()
    .isEmail()
    .withMessage('Valid business owner email is required'),
  body('ca_email')
    .optional()
    .isEmail()
    .withMessage('Valid CA email is required'),
  body('additional_emails')
    .optional()
    .isArray()
    .withMessage('Additional emails must be an array')
], EmailReportController.updateEmailRecipients);

/**
 * @route GET /api/v1/email-reports/history
 * @desc Get email report history
 * @access Public (for testing)
 */
router.get('/history', EmailReportController.getReportHistory);

/**
 * @route POST /api/v1/email-reports/scheduler/start
 * @desc Initialize or restart email scheduler
 * @access Public (for testing)
 */
router.post('/scheduler/start', EmailReportController.initializeScheduler);

/**
 * @route POST /api/v1/email-reports/scheduler/stop
 * @desc Stop email scheduler
 * @access Public (for testing)
 */
router.post('/scheduler/stop', EmailReportController.stopScheduler);

module.exports = router;
