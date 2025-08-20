# Enhanced POS System API Documentation

## Overview

This document describes the enhanced POS system API endpoints that include automatic invoice generation, home delivery options, and advanced stock control features.

## New Features

### 1. Automatic Invoice Generation
- Every POS transaction automatically generates an invoice with unique demo numbering
- Invoice numbers follow the format: `INV-DEMO-001`, `INV-DEMO-002`, etc.
- Business owners can later customize invoice numbering formats

### 2. Home Delivery Options
- POS transactions can include home delivery with date/time selection
- Delivery charges are automatically calculated and added to the total
- Delivery status tracking throughout the fulfillment process

### 3. Advanced Stock Control
- Products cannot be deleted (soft delete only for data integrity)
- Out-of-stock products are hidden from website and POS
- Real-time stock tracking with movement audit trail

## API Endpoints

### Enhanced POS Transaction Processing

#### POST `/api/v1/pos/process-transaction-enhanced`

Process a POS transaction with delivery options and automatic invoice generation.

**Request Body:**
```json
{
  "items": [
    {
      "product_id": 1,
      "quantity": 2,
      "unit_price": 1500.00,
      "discount_amount": 0
    }
  ],
  "customer_id": 1,
  "customer_name": "John Doe",
  "customer_phone": "+91-9876543210",
  "customer_email": "john@example.com",
  "subtotal": 3000.00,
  "tax_amount": 540.00,
  "discount_amount": 0,
  "notes": "Customer requested express delivery",
  "payment_method_id": 1,
  "payment_amount": 3640.00,
  "payment_reference": "TXN123456",
  
  // Home Delivery Options
  "is_home_delivery": true,
  "delivery_date": "2025-08-25",
  "delivery_time": "10:00 AM - 12:00 PM",
  "delivery_address": "123 Main Street, City, State 12345",
  "delivery_charge": 100.00,
  "delivery_notes": "Call before delivery",
  
  // Invoice Options
  "auto_generate_invoice": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Transaction processed successfully",
  "data": {
    "transaction": {
      "id": 1,
      "transaction_number": "TXN-1692467890123",
      "total_amount": 3640.00,
      "is_home_delivery": true,
      "delivery_status": "pending",
      "status": "completed",
      "payment_status": "paid"
    },
    "invoice": {
      "id": 1,
      "invoice_number": "INV-DEMO-001",
      "total_amount": 3640.00,
      "status": "draft"
    },
    "change_amount": 0.00
  }
}
```

### Stock Management

#### GET `/api/v1/pos/available-products-enhanced`

Get available products for POS with advanced filtering.

**Query Parameters:**
- `brand` - Filter by brand (indikriti, winsomeLane)
- `category` - Filter by category ID
- `search` - Search by name, SKU, or product ID
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 50)

**Response:**
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": 1,
        "product_id": "IND-001",
        "sku": "WH-001",
        "name": "Wireless Headphones",
        "stock_quantity": 25,
        "stock_status": "in_stock",
        "minimum_order_quantity": 1,
        "maximum_order_quantity": null,
        "is_stock_managed": true,
        "selling_price": 1500.00
      }
    ],
    "pagination": {
      "total": 17,
      "page": 1,
      "limit": 50,
      "totalPages": 1
    }
  }
}
```

#### POST `/api/v1/pos/check-stock-enhanced`

Check stock availability for multiple products.

**Request Body:**
```json
{
  "items": [
    {
      "product_id": 1,
      "quantity": 5
    },
    {
      "product_id": 2,
      "quantity": 2
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "all_available": true,
    "items": [
      {
        "product_id": 1,
        "product_name": "Wireless Headphones",
        "requested_quantity": 5,
        "available_quantity": 25,
        "stock_status": "in_stock",
        "available": true,
        "reason": "Available"
      },
      {
        "product_id": 2,
        "product_name": "Bluetooth Speaker",
        "requested_quantity": 2,
        "available_quantity": 0,
        "stock_status": "out_of_stock",
        "available": false,
        "reason": "Out of stock"
      }
    ]
  }
}
```

### Delivery Management

#### PUT `/api/v1/pos/transactions/:transactionId/delivery-status`

Update delivery status for home delivery orders.

**Request Body:**
```json
{
  "delivery_status": "in_transit",
  "delivery_notes": "Package dispatched via courier"
}
```

**Valid Delivery Statuses:**
- `pending` - Order placed, delivery not yet scheduled
- `scheduled` - Delivery date/time confirmed
- `in_transit` - Package is on the way
- `delivered` - Successfully delivered
- `failed` - Delivery attempt failed
- `cancelled` - Delivery cancelled

### Invoice Management

#### POST `/api/v1/pos/transactions/:transactionId/generate-invoice`

Manually generate invoice for a transaction.

**Request Body:**
```json
{
  "dueDate": "2025-09-25",
  "terms": "Payment due within 30 days"
}
```

#### GET `/api/v1/pos/transactions/:transactionId/invoice`

Get invoice for a specific transaction.

#### GET `/api/v1/pos/invoices`

Get invoices with filtering options.

**Query Parameters:**
- `page` - Page number
- `limit` - Items per page
- `status` - Filter by status (draft, sent, paid, overdue, cancelled)
- `customerId` - Filter by customer
- `dateFrom` - Filter from date
- `dateTo` - Filter to date
- `search` - Search by invoice number or customer name

#### PUT `/api/v1/pos/invoices/:invoiceId/status`

Update invoice status.

**Request Body:**
```json
{
  "status": "paid"
}
```

## Database Schema Changes

### New Tables

#### `invoice_sequences`
Manages invoice numbering with support for demo and custom formats.

#### `stock_movements`
Tracks all stock changes with detailed audit trail.

### Enhanced Tables

#### `pos_transactions` - New Fields
- `is_home_delivery` - Boolean flag for delivery orders
- `delivery_date` - Scheduled delivery date
- `delivery_time` - Delivery time slot
- `delivery_address` - Delivery address
- `delivery_charge` - Delivery fee amount
- `delivery_status` - Current delivery status
- `delivery_notes` - Special delivery instructions
- `auto_generate_invoice` - Auto-invoice flag

#### `products` - New Fields
- `is_stock_managed` - Whether stock is tracked
- `low_stock_threshold` - Minimum stock alert level
- `is_out_of_stock` - Out of stock flag
- `stock_status` - Current stock status
- `deleted_at` - Soft delete timestamp
- `is_deleted` - Soft delete flag
- `is_visible_on_website` - Website visibility
- `is_visible_in_pos` - POS visibility
- `minimum_order_quantity` - Minimum order amount
- `maximum_order_quantity` - Maximum order amount

## Stock Status Values

- `in_stock` - Product available
- `low_stock` - Below threshold
- `out_of_stock` - No stock available
- `discontinued` - Product discontinued

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

## Production Deployment

1. Run migrations to create new database structure
2. Seed demo invoice sequence
3. Update existing products with new stock control fields
4. Configure delivery charges and time slots
5. Test invoice generation and delivery workflows

## Security Considerations

- All endpoints require proper authentication
- Stock movements are logged with user attribution
- Invoice numbers are generated atomically to prevent duplicates
- Delivery addresses are validated for security
