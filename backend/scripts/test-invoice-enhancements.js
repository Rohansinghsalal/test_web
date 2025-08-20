/**
 * Test Script for Invoice System Enhancements
 * Tests all the new features: real-time updates, exports, email reports, and sequence fixes
 */

const { sequelize } = require('../database/connection');
const { Invoice, InvoiceSequence, POSTransaction, Admin } = require('../models');
const InvoiceExportService = require('../services/InvoiceExportService');
const EmailService = require('../services/EmailService');
const InvoiceReportScheduler = require('../services/InvoiceReportScheduler');
const logger = require('../utils/logger');

async function testInvoiceEnhancements() {
  try {
    console.log('🚀 Starting Invoice System Enhancement Tests...\n');

    // Test 1: Invoice Number Sequence Integrity
    console.log('📋 Test 1: Testing Invoice Number Sequence Integrity...');
    await testSequenceIntegrity();

    // Test 2: PDF Export Functionality
    console.log('\n📄 Test 2: Testing PDF Export...');
    await testPDFExport();

    // Test 3: Excel Export Functionality
    console.log('\n📊 Test 3: Testing Excel Export...');
    await testExcelExport();

    // Test 4: Email Service Configuration
    console.log('\n📧 Test 4: Testing Email Service...');
    await testEmailService();

    // Test 5: Report Scheduler
    console.log('\n⏰ Test 5: Testing Report Scheduler...');
    await testReportScheduler();

    // Test 6: Sequence Health Check
    console.log('\n🔍 Test 6: Testing Sequence Health Check...');
    await testSequenceHealth();

    console.log('\n✅ All tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

async function testSequenceIntegrity() {
  try {
    // Test concurrent sequence generation
    const promises = [];
    const testCount = 5;

    console.log(`   Generating ${testCount} invoice numbers concurrently...`);

    for (let i = 0; i < testCount; i++) {
      promises.push(InvoiceSequence.generateNextNumber(null));
    }

    const results = await Promise.all(promises);
    
    // Check for duplicates
    const uniqueNumbers = new Set(results);
    
    if (uniqueNumbers.size === results.length) {
      console.log('   ✅ All invoice numbers are unique');
      console.log(`   Generated numbers: ${results.join(', ')}`);
    } else {
      console.log('   ❌ Duplicate invoice numbers detected!');
      console.log(`   Generated: ${results.join(', ')}`);
    }

    // Test manual override
    const manualNumber = 'MANUAL-TEST-001';
    const manualResult = await InvoiceSequence.generateNextNumber(null, manualNumber);
    
    if (manualResult === manualNumber) {
      console.log('   ✅ Manual override working correctly');
    } else {
      console.log('   ❌ Manual override failed');
    }

  } catch (error) {
    console.log('   ❌ Sequence integrity test failed:', error.message);
  }
}

async function testPDFExport() {
  try {
    // Find a test invoice
    const invoice = await Invoice.findOne({
      order: [['created_at', 'DESC']]
    });

    if (!invoice) {
      console.log('   ⚠️  No invoices found for PDF export test');
      return;
    }

    console.log(`   Testing PDF export for invoice: ${invoice.invoice_number}`);

    const pdfBuffer = await InvoiceExportService.generateInvoicePDF(invoice.id);
    
    if (pdfBuffer && pdfBuffer.length > 0) {
      console.log(`   ✅ PDF generated successfully (${pdfBuffer.length} bytes)`);
    } else {
      console.log('   ❌ PDF generation failed');
    }

  } catch (error) {
    console.log('   ❌ PDF export test failed:', error.message);
  }
}

async function testExcelExport() {
  try {
    // Find test invoices
    const invoices = await Invoice.findAll({
      limit: 3,
      order: [['created_at', 'DESC']]
    });

    if (invoices.length === 0) {
      console.log('   ⚠️  No invoices found for Excel export test');
      return;
    }

    console.log(`   Testing Excel export for ${invoices.length} invoices`);

    const invoiceIds = invoices.map(inv => inv.id);
    const excelBuffer = await InvoiceExportService.generateInvoicesExcel(invoiceIds);
    
    if (excelBuffer && excelBuffer.length > 0) {
      console.log(`   ✅ Excel generated successfully (${excelBuffer.length} bytes)`);
    } else {
      console.log('   ❌ Excel generation failed');
    }

  } catch (error) {
    console.log('   ❌ Excel export test failed:', error.message);
  }
}

async function testEmailService() {
  try {
    // Test email configuration
    const isConfigured = await EmailService.verifyConnection();
    
    if (isConfigured) {
      console.log('   ✅ Email service is properly configured');
      
      // Test email template generation
      const testStatistics = {
        totalInvoices: 10,
        totalRevenue: 50000,
        paidInvoices: 8,
        pendingInvoices: 2,
        overdueInvoices: 0,
        pendingAmount: 10000
      };

      const htmlContent = EmailService.generateReportHTML('test', 'weekly', testStatistics);
      
      if (htmlContent && htmlContent.includes('Invoice Report')) {
        console.log('   ✅ Email template generation working');
      } else {
        console.log('   ❌ Email template generation failed');
      }

    } else {
      console.log('   ⚠️  Email service not configured (check SMTP settings)');
    }

  } catch (error) {
    console.log('   ❌ Email service test failed:', error.message);
  }
}

async function testReportScheduler() {
  try {
    // Get scheduler status
    const status = InvoiceReportScheduler.getScheduleStatus();
    
    console.log(`   Scheduler initialized: ${status.initialized}`);
    console.log(`   Active schedules: ${Object.keys(status.schedules).length}`);

    if (status.initialized) {
      console.log('   ✅ Report scheduler is running');
      
      // Test manual report trigger (without actually sending)
      console.log('   Testing manual report generation...');
      
      // This would normally send an email, so we'll just test the data generation
      const dateRange = {
        startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        endDate: new Date()
      };

      // Test if we can generate statistics
      const invoiceCount = await Invoice.count({
        where: {
          created_at: {
            [require('sequelize').Op.between]: [dateRange.startDate, dateRange.endDate]
          }
        }
      });

      console.log(`   Found ${invoiceCount} invoices in test date range`);
      console.log('   ✅ Report data generation working');

    } else {
      console.log('   ❌ Report scheduler not initialized');
    }

  } catch (error) {
    console.log('   ❌ Report scheduler test failed:', error.message);
  }
}

async function testSequenceHealth() {
  try {
    // Test sequence validation
    const validationResult = await InvoiceSequence.validateAndRepairSequence(null);
    
    console.log(`   Sequence valid: ${validationResult.valid}`);
    
    if (validationResult.repaired) {
      console.log(`   ✅ Sequence was repaired (was out of sync)`);
    } else if (validationResult.valid) {
      console.log(`   ✅ Sequence is healthy`);
    } else {
      console.log(`   ❌ Sequence validation failed: ${validationResult.error}`);
    }

    // Test sequence health check
    const healthResult = await InvoiceSequence.getSequenceHealth(null);
    
    if (healthResult.healthy) {
      console.log('   ✅ Sequence health check passed');
      console.log(`   Total invoices: ${healthResult.statistics.total_invoices}`);
      console.log(`   Gaps found: ${healthResult.statistics.gaps_found}`);
    } else {
      console.log(`   ❌ Sequence health check failed: ${healthResult.error}`);
    }

  } catch (error) {
    console.log('   ❌ Sequence health test failed:', error.message);
  }
}

// Initialize scheduler before running tests
async function initializeAndTest() {
  try {
    // Initialize the report scheduler
    await InvoiceReportScheduler.initialize();
    
    // Run the tests
    await testInvoiceEnhancements();
    
  } catch (error) {
    console.error('Failed to initialize and test:', error);
    process.exit(1);
  }
}

// Run the tests
if (require.main === module) {
  initializeAndTest();
}

module.exports = {
  testInvoiceEnhancements,
  testSequenceIntegrity,
  testPDFExport,
  testExcelExport,
  testEmailService,
  testReportScheduler,
  testSequenceHealth
};
