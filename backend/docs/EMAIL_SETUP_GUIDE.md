# Email Services Setup Guide

## Overview
This guide explains how to configure and use the email services for automated invoice reports and notifications.

## Environment Variables Setup

Add the following environment variables to your `.env` file:

```env
# SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-business-email@gmail.com
SMTP_PASS=your-app-password

# Email Recipients
BUSINESS_OWNER_EMAIL=owner@yourcompany.com
CA_EMAIL=ca@yourcompany.com
ADDITIONAL_REPORT_EMAILS=admin@yourcompany.com,manager@yourcompany.com

# Optional Email Settings
SMTP_FROM_NAME=Your Business Name
SMTP_FROM_EMAIL=noreply@yourcompany.com
```

## Gmail Setup Instructions

### 1. Enable 2-Factor Authentication
- Go to your Google Account settings
- Enable 2-Factor Authentication

### 2. Generate App Password
- Go to Google Account > Security > App passwords
- Generate a new app password for "Mail"
- Use this password in `SMTP_PASS` (not your regular Gmail password)

### 3. Alternative SMTP Providers

#### SendGrid
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASS=your-sendgrid-api-key
```

#### Mailgun
```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-mailgun-username
SMTP_PASS=your-mailgun-password
```

## API Endpoints

### Check Email Configuration Status
```bash
GET /api/v1/email-reports/status
```

### Test Email Configuration
```bash
POST /api/v1/email-reports/test
Content-Type: application/json

{
  "test_email": "test@example.com"
}
```

### Trigger Manual Report
```bash
POST /api/v1/email-reports/trigger
Content-Type: application/json

{
  "period": "weekly"  // weekly, monthly, yearly
}
```

### Update Email Recipients
```bash
PUT /api/v1/email-reports/recipients
Content-Type: application/json

{
  "business_owner_email": "owner@company.com",
  "ca_email": "ca@company.com",
  "additional_emails": ["admin@company.com", "manager@company.com"]
}
```

### Start/Stop Scheduler
```bash
POST /api/v1/email-reports/scheduler/start
POST /api/v1/email-reports/scheduler/stop
```

## Automated Report Schedule

- **Weekly Reports**: Every Monday at 9:00 AM IST
- **Monthly Reports**: 1st of every month at 10:00 AM IST
- **Yearly Reports**: January 1st at 11:00 AM IST

## Email Template Features

### Professional HTML Design
- Responsive email layout
- Company branding support
- Visual statistics with charts
- Professional color scheme

### Report Content
- Total invoices count
- Revenue statistics
- Payment success rate
- Overdue invoices count
- Pending amounts
- Excel attachment with detailed data

### Excel Attachment
- **Summary Sheet**: Overview of all invoices
- **Items Sheet**: Detailed line items
- **Statistics**: Comprehensive analysis

## Testing Email Services

### 1. Test SMTP Configuration
```javascript
// Test if email service is properly configured
const isConfigured = await EmailService.verifyConnection();
console.log('Email configured:', isConfigured);
```

### 2. Send Test Email
```javascript
// Send a test email to verify setup
const result = await EmailService.sendTestEmail('test@example.com');
console.log('Test email result:', result);
```

### 3. Generate Manual Report
```javascript
// Trigger a manual report for testing
const result = await InvoiceReportScheduler.triggerManualReport('weekly');
console.log('Manual report result:', result);
```

## Troubleshooting

### Common Issues

#### 1. Authentication Failed
- **Cause**: Wrong username/password or 2FA not enabled
- **Solution**: Use app password, enable 2FA

#### 2. Connection Timeout
- **Cause**: Firewall or network issues
- **Solution**: Check firewall settings, try different SMTP port

#### 3. Email Not Delivered
- **Cause**: Spam filters, wrong recipient email
- **Solution**: Check spam folder, verify email addresses

#### 4. SSL/TLS Errors
- **Cause**: Certificate issues
- **Solution**: Set `SMTP_SECURE=false` for port 587

### Debug Mode
Enable debug logging by setting:
```env
DEBUG=nodemailer:*
```

## Security Best Practices

1. **Use App Passwords**: Never use your main email password
2. **Environment Variables**: Store credentials in .env file
3. **Secure SMTP**: Use TLS/SSL encryption
4. **Rate Limiting**: Implement email rate limiting in production
5. **Validation**: Validate all email addresses before sending

## Production Deployment

### 1. Environment Setup
- Set all required environment variables
- Test email configuration before deployment

### 2. Monitoring
- Monitor email delivery success rates
- Set up alerts for failed email deliveries
- Log all email activities

### 3. Backup Recipients
- Configure multiple recipients for critical reports
- Set up fallback email addresses

## Email Service Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Scheduler     │───▶│  Email Service   │───▶│   SMTP Server   │
│   (Cron Jobs)   │    │  (Templates)     │    │   (Gmail/etc)   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Manual        │    │  Excel Export    │    │   Recipients    │
│   Triggers      │    │  Service         │    │   (Business)    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Support

For additional support or custom email templates:
1. Check the logs in `backend/logs/`
2. Test individual components using the test script
3. Verify SMTP credentials with your email provider
4. Contact your system administrator for production issues
