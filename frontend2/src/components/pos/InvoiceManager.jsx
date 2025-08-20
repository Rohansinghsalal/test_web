/**
 * Invoice Manager Component
 * Manages invoices generated from POS transactions
 */

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { FiFileText, FiEye, FiEdit, FiDownload, FiSearch, FiFilter, FiFile, FiGrid, FiMail, FiSend } from 'react-icons/fi';
import { Card, Button, Input, Select, Modal } from '../ui';
import { formatProductPrice } from '../../utils/priceUtils';

export default function InvoiceManager() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedInvoices, setSelectedInvoices] = useState([]);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailData, setEmailData] = useState({
    to: '',
    cc: '',
    subject: '',
    message: '',
    invoiceIds: []
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });

  const invoiceStatuses = [
    { value: '', label: 'All Statuses' },
    { value: 'draft', label: 'Draft' },
    { value: 'sent', label: 'Sent' },
    { value: 'paid', label: 'Paid' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'cancelled', label: 'Cancelled' }
  ];

  useEffect(() => {
    fetchInvoices();
  }, [pagination.page, statusFilter, searchTerm]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        ...(statusFilter && { status: statusFilter }),
        ...(searchTerm && { search: searchTerm })
      });

      const response = await fetch(`${API_BASE_URL}/pos/invoices?${params}`);
      
      if (response.ok) {
        const data = await response.json();
        setInvoices(data.data || []);
        setPagination(prev => ({
          ...prev,
          total: data.pagination?.total || 0,
          totalPages: data.pagination?.totalPages || 0
        }));
      } else {
        toast.error('Failed to fetch invoices');
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
      toast.error('Error loading invoices');
    } finally {
      setLoading(false);
    }
  };

  const updateInvoiceStatus = async (invoiceId, newStatus) => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/pos/invoices/${invoiceId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        toast.success('Invoice status updated successfully');
        fetchInvoices();
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to update invoice status');
      }
    } catch (error) {
      console.error('Error updating invoice status:', error);
      toast.error('Error updating invoice status');
    }
  };

  const viewInvoiceDetails = async (invoiceId) => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoices/${invoiceId}`);

      if (response.ok) {
        const data = await response.json();
        setSelectedInvoice(data.data);
        setShowInvoiceModal(true);
      } else {
        toast.error('Failed to fetch invoice details');
      }
    } catch (error) {
      console.error('Error fetching invoice details:', error);
      toast.error('Error loading invoice details');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'sent':
        return 'bg-blue-100 text-blue-800';
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'overdue':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handleSearch = (value) => {
    setSearchTerm(value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleStatusFilter = (value) => {
    setStatusFilter(value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const exportInvoicePDF = async (invoiceId) => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoices/export/${invoiceId}/pdf`);

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice_${invoiceId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success('Invoice PDF downloaded successfully');
      } else {
        toast.error('Failed to download invoice PDF');
      }
    } catch (error) {
      console.error('Error downloading invoice PDF:', error);
      toast.error('Error downloading invoice PDF');
    }
  };

  const exportInvoicesExcel = async (invoiceIds) => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoices/export/excel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ invoice_ids: invoiceIds })
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoices_export.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success('Invoices Excel downloaded successfully');
      } else {
        toast.error('Failed to download invoices Excel');
      }
    } catch (error) {
      console.error('Error downloading invoices Excel:', error);
      toast.error('Error downloading invoices Excel');
    }
  };

  const previewInvoicePDF = async (invoiceId) => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const url = `${API_BASE_URL}/invoices/export/${invoiceId}/preview`;
      window.open(url, '_blank');
      toast.success('Opening PDF preview in new tab');
    } catch (error) {
      console.error('Error previewing invoice PDF:', error);
      toast.error('Error previewing invoice PDF');
    }
  };

  const handleInvoiceSelection = (invoiceId, isSelected) => {
    if (isSelected) {
      setSelectedInvoices([...selectedInvoices, invoiceId]);
    } else {
      setSelectedInvoices(selectedInvoices.filter(id => id !== invoiceId));
    }
  };

  const handleSelectAll = (isSelected) => {
    if (isSelected) {
      setSelectedInvoices(invoices.map(invoice => invoice.id));
    } else {
      setSelectedInvoices([]);
    }
  };

  // Email functionality
  const sendSingleInvoiceEmail = async (invoiceId) => {
    try {
      // First get the invoice details to pre-fill email data
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoices/${invoiceId}`);

      if (response.ok) {
        const data = await response.json();
        const invoice = data.data;

        setEmailData({
          to: invoice.customer_email || '',
          cc: '',
          subject: `Invoice ${invoice.invoice_number} - ${invoice.customer_name || 'Customer'}`,
          message: `Dear ${invoice.customer_name || 'Customer'},\n\nPlease find attached your invoice ${invoice.invoice_number} for the amount of ₹${invoice.total_amount}.\n\nThank you for your business!\n\nBest regards,\nYour Company`,
          invoiceIds: [invoiceId]
        });
        setShowEmailModal(true);
      } else {
        toast.error('Failed to fetch invoice details for email');
      }
    } catch (error) {
      console.error('Error preparing email:', error);
      toast.error('Error preparing email');
    }
  };

  const sendBulkInvoiceEmail = () => {
    if (selectedInvoices.length === 0) {
      toast.error('Please select invoices to send');
      return;
    }

    setEmailData({
      to: '',
      cc: '',
      subject: `${selectedInvoices.length} Invoice${selectedInvoices.length > 1 ? 's' : ''} from Your Company`,
      message: `Dear Customer,\n\nPlease find attached ${selectedInvoices.length} invoice${selectedInvoices.length > 1 ? 's' : ''} from our company.\n\nThank you for your business!\n\nBest regards,\nYour Company`,
      invoiceIds: selectedInvoices
    });
    setShowEmailModal(true);
  };

  const sendEmail = async () => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

      const emailPayload = {
        to: emailData.to,
        cc: emailData.cc || undefined,
        subject: emailData.subject,
        message: emailData.message,
        invoice_ids: emailData.invoiceIds
      };

      const response = await fetch(`${API_BASE_URL}/invoices/send-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(emailPayload)
      });

      if (response.ok) {
        toast.success(`Email sent successfully to ${emailData.to}`);
        setShowEmailModal(false);
        setEmailData({
          to: '',
          cc: '',
          subject: '',
          message: '',
          invoiceIds: []
        });
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to send email');
      }
    } catch (error) {
      console.error('Error sending email:', error);
      toast.error('Error sending email');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Invoice Management</h1>
        <div className="flex space-x-2">
          {selectedInvoices.length > 0 && (
            <>
              <Button
                variant="outline"
                onClick={sendBulkInvoiceEmail}
                className="bg-blue-50 hover:bg-blue-100 text-blue-600"
              >
                <FiSend className="mr-2" />
                Email Selected ({selectedInvoices.length})
              </Button>
              <Button
                variant="outline"
                onClick={() => exportInvoicesExcel(selectedInvoices)}
              >
                <FiGrid className="mr-2" />
                Export Selected ({selectedInvoices.length})
              </Button>
            </>
          )}
          <Button onClick={fetchInvoices} disabled={loading}>
            <FiFileText className="mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Invoices
            </label>
            <Input
              placeholder="Search by invoice number or customer..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              icon={<FiSearch />}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status Filter
            </label>
            <Select
              value={statusFilter}
              onChange={(e) => handleStatusFilter(e.target.value)}
            >
              {invoiceStatuses.map(status => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </Select>
          </div>
          
          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('');
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
            >
              <FiFilter className="mr-2" />
              Clear Filters
            </Button>
          </div>
        </div>
      </Card>

      {/* Invoices Table */}
      <Card title="Invoices">
        {loading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2">Loading invoices...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={selectedInvoices.length === invoices.length && invoices.length > 0}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Invoice Number
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedInvoices.includes(invoice.id)}
                        onChange={(e) => handleInvoiceSelection(invoice.id, e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {invoice.invoice_number}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{invoice.customer_name}</div>
                      {invoice.customer_phone && (
                        <div className="text-sm text-gray-500">{invoice.customer_phone}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ₹{parseFloat(invoice.total_amount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(invoice.status)}`}>
                        {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(invoice.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex flex-wrap gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => viewInvoiceDetails(invoice.id)}
                        >
                          <FiEye className="mr-1" />
                          View
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => previewInvoicePDF(invoice.id)}
                        >
                          <FiFile className="mr-1" />
                          Preview
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => exportInvoicePDF(invoice.id)}
                        >
                          <FiDownload className="mr-1" />
                          PDF
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => sendSingleInvoiceEmail(invoice.id)}
                          className="bg-blue-50 hover:bg-blue-100 text-blue-600"
                        >
                          <FiMail className="mr-1" />
                          Email
                        </Button>

                        {invoice.status === 'draft' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateInvoiceStatus(invoice.id, 'sent')}
                          >
                            Send
                          </Button>
                        )}

                        {(invoice.status === 'sent' || invoice.status === 'overdue') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateInvoiceStatus(invoice.id, 'paid')}
                          >
                            Mark Paid
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {invoices.length === 0 && !loading && (
              <div className="text-center py-8 text-gray-500">
                No invoices found
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex justify-between items-center mt-4 pt-4 border-t">
            <div className="text-sm text-gray-700">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
              {pagination.total} results
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Invoice Details Modal */}
      {showInvoiceModal && selectedInvoice && (
        <Modal
          isOpen={showInvoiceModal}
          onClose={() => setShowInvoiceModal(false)}
          title={`Invoice ${selectedInvoice.invoice_number}`}
          size="lg"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-gray-900">Customer Information</h4>
                <p className="text-sm text-gray-600">{selectedInvoice.customer_name}</p>
                {selectedInvoice.customer_phone && (
                  <p className="text-sm text-gray-600">{selectedInvoice.customer_phone}</p>
                )}
                {selectedInvoice.customer_email && (
                  <p className="text-sm text-gray-600">{selectedInvoice.customer_email}</p>
                )}
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Invoice Details</h4>
                <p className="text-sm text-gray-600">Number: {selectedInvoice.invoice_number}</p>
                <p className="text-sm text-gray-600">Date: {new Date(selectedInvoice.created_at).toLocaleDateString()}</p>
                <p className="text-sm text-gray-600">Status: {selectedInvoice.status}</p>
              </div>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Amount Details</h4>
              <div className="bg-gray-50 p-3 rounded">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>₹{parseFloat(selectedInvoice.subtotal).toFixed(2)}</span>
                </div>
                {selectedInvoice.delivery_charge > 0 && (
                  <div className="flex justify-between">
                    <span>Delivery Charge:</span>
                    <span>₹{parseFloat(selectedInvoice.delivery_charge).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold border-t pt-2 mt-2">
                  <span>Total:</span>
                  <span>₹{parseFloat(selectedInvoice.total_amount).toFixed(2)}</span>
                </div>
              </div>
            </div>
            
            {selectedInvoice.notes && (
              <div>
                <h4 className="font-medium text-gray-900">Notes</h4>
                <p className="text-sm text-gray-600">{selectedInvoice.notes}</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Email Modal */}
      {showEmailModal && (
        <Modal
          isOpen={showEmailModal}
          onClose={() => setShowEmailModal(false)}
          title={`Send Email - ${emailData.invoiceIds.length} Invoice${emailData.invoiceIds.length > 1 ? 's' : ''}`}
          size="lg"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                To (Email Address) *
              </label>
              <Input
                type="email"
                value={emailData.to}
                onChange={(e) => setEmailData(prev => ({ ...prev, to: e.target.value }))}
                placeholder="recipient@example.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                CC (Optional)
              </label>
              <Input
                type="email"
                value={emailData.cc}
                onChange={(e) => setEmailData(prev => ({ ...prev, cc: e.target.value }))}
                placeholder="cc@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Subject *
              </label>
              <Input
                type="text"
                value={emailData.subject}
                onChange={(e) => setEmailData(prev => ({ ...prev, subject: e.target.value }))}
                placeholder="Email subject"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Message *
              </label>
              <textarea
                value={emailData.message}
                onChange={(e) => setEmailData(prev => ({ ...prev, message: e.target.value }))}
                placeholder="Email message"
                rows={6}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div className="bg-blue-50 p-3 rounded-md">
              <p className="text-sm text-blue-800">
                <strong>Invoices to be sent:</strong> {emailData.invoiceIds.join(', ')}
              </p>
              <p className="text-xs text-blue-600 mt-1">
                PDF invoices will be automatically attached to the email.
              </p>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowEmailModal(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={sendEmail}
                disabled={!emailData.to || !emailData.subject || !emailData.message}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <FiSend className="mr-2" />
                Send Email
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
