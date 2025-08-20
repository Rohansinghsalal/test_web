/**
 * Invoice Sequence Manager Component
 * Allows business owners to customize invoice numbering system
 */

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { FiSettings, FiPlus, FiEdit, FiCheck, FiX, FiEye, FiRefreshCw } from 'react-icons/fi';
import { Card, Button, Input, Select, Modal, TextArea } from '../ui';

export default function InvoiceSequenceManager() {
  const [sequences, setSequences] = useState([]);
  const [activeSequence, setActiveSequence] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedSequence, setSelectedSequence] = useState(null);
  const [previewNumber, setPreviewNumber] = useState('');
  const [formData, setFormData] = useState({
    prefix: 'INV',
    format: '{prefix}{separator}{year}{separator}{number:4}',
    separator: '-',
    reset_frequency: 'yearly',
    allow_manual_override: true,
    start_number: 1
  });

  useEffect(() => {
    fetchSequences();
    fetchActiveSequence();
    fetchTemplates();
  }, []);

  useEffect(() => {
    if (formData.prefix && formData.format) {
      previewInvoiceNumber();
    }
  }, [formData.prefix, formData.format, formData.separator]);

  const fetchSequences = async () => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoice-sequences`);
      
      if (response.ok) {
        const data = await response.json();
        setSequences(data.data || []);
      } else {
        toast.error('Failed to fetch invoice sequences');
      }
    } catch (error) {
      console.error('Error fetching sequences:', error);
      toast.error('Error loading sequences');
    }
  };

  const fetchActiveSequence = async () => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoice-sequences/active`);
      
      if (response.ok) {
        const data = await response.json();
        setActiveSequence(data.data);
      }
    } catch (error) {
      console.error('Error fetching active sequence:', error);
    }
  };

  const fetchTemplates = async () => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoice-sequences/templates`);
      
      if (response.ok) {
        const data = await response.json();
        setTemplates(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
    }
  };

  const previewInvoiceNumber = async () => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoice-sequences/preview`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          format: formData.format,
          prefix: formData.prefix,
          separator: formData.separator,
          current_number: 0
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setPreviewNumber(data.data.preview);
      }
    } catch (error) {
      console.error('Error previewing number:', error);
    }
  };

  const createSequence = async () => {
    setLoading(true);
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoice-sequences`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast.success('Invoice sequence created successfully');
        setShowCreateModal(false);
        resetForm();
        fetchSequences();
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to create sequence');
      }
    } catch (error) {
      console.error('Error creating sequence:', error);
      toast.error('Error creating sequence');
    } finally {
      setLoading(false);
    }
  };

  const updateSequence = async () => {
    setLoading(true);
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoice-sequences/${selectedSequence.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast.success('Invoice sequence updated successfully');
        setShowEditModal(false);
        resetForm();
        fetchSequences();
        if (activeSequence && activeSequence.id === selectedSequence.id) {
          fetchActiveSequence();
        }
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to update sequence');
      }
    } catch (error) {
      console.error('Error updating sequence:', error);
      toast.error('Error updating sequence');
    } finally {
      setLoading(false);
    }
  };

  const setActiveSequenceHandler = async (sequenceId) => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/invoice-sequences/${sequenceId}/activate`, {
        method: 'PUT'
      });

      if (response.ok) {
        toast.success('Active sequence updated successfully');
        fetchSequences();
        fetchActiveSequence();
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to set active sequence');
      }
    } catch (error) {
      console.error('Error setting active sequence:', error);
      toast.error('Error setting active sequence');
    }
  };

  const resetForm = () => {
    setFormData({
      prefix: 'INV',
      format: '{prefix}{separator}{year}{separator}{number:4}',
      separator: '-',
      reset_frequency: 'yearly',
      allow_manual_override: true,
      start_number: 1
    });
    setPreviewNumber('');
    setSelectedSequence(null);
  };

  const openEditModal = (sequence) => {
    setSelectedSequence(sequence);
    setFormData({
      prefix: sequence.prefix,
      format: sequence.format,
      separator: sequence.separator || '-',
      reset_frequency: sequence.reset_frequency || 'yearly',
      allow_manual_override: sequence.allow_manual_override !== false,
      start_number: sequence.current_number + 1
    });
    setShowEditModal(true);
  };

  const applyTemplate = (template) => {
    setFormData(prev => ({
      ...prev,
      format: template.format
    }));
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const resetFrequencyOptions = [
    { value: 'never', label: 'Never Reset' },
    { value: 'yearly', label: 'Reset Yearly' },
    { value: 'monthly', label: 'Reset Monthly' },
    { value: 'daily', label: 'Reset Daily' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Invoice Number Settings</h1>
        <div className="flex space-x-3">
          <Button onClick={fetchSequences} variant="outline">
            <FiRefreshCw className="mr-2" />
            Refresh
          </Button>
          <Button onClick={() => setShowCreateModal(true)}>
            <FiPlus className="mr-2" />
            Create Sequence
          </Button>
        </div>
      </div>

      {/* Active Sequence */}
      {activeSequence && (
        <Card title="Current Active Sequence">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Configuration</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Prefix:</span>
                  <span className="font-medium">{activeSequence.prefix}</span>
                </div>
                <div className="flex justify-between">
                  <span>Format:</span>
                  <span className="font-medium font-mono text-xs">{activeSequence.format}</span>
                </div>
                <div className="flex justify-between">
                  <span>Current Number:</span>
                  <span className="font-medium">{activeSequence.current_number}</span>
                </div>
                <div className="flex justify-between">
                  <span>Reset Frequency:</span>
                  <span className="font-medium capitalize">{activeSequence.reset_frequency?.replace('_', ' ')}</span>
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Next Invoice Number</h4>
              <div className="bg-blue-50 p-3 rounded-md">
                <p className="text-lg font-mono font-bold text-blue-900">
                  {activeSequence.prefix}{activeSequence.separator || '-'}{new Date().getFullYear()}{activeSequence.separator || '-'}{String(activeSequence.current_number + 1).padStart(4, '0')}
                </p>
              </div>
              <Button
                className="mt-3"
                size="sm"
                variant="outline"
                onClick={() => openEditModal(activeSequence)}
              >
                <FiEdit className="mr-1" />
                Edit
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* All Sequences */}
      <Card title="All Invoice Sequences">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Prefix
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Format
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Current Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sequences.map((sequence) => (
                <tr key={sequence.id} className={sequence.is_active ? 'bg-blue-50' : ''}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {sequence.prefix}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-xs font-mono text-gray-500">
                    {sequence.format}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {sequence.current_number}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      sequence.is_active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {sequence.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(sequence)}
                    >
                      <FiEdit className="mr-1" />
                      Edit
                    </Button>
                    {!sequence.is_active && (
                      <Button
                        size="sm"
                        onClick={() => setActiveSequenceHandler(sequence.id)}
                      >
                        <FiCheck className="mr-1" />
                        Activate
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {sequences.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No invoice sequences found
            </div>
          )}
        </div>
      </Card>

      {/* Create Modal */}
      {showCreateModal && (
        <Modal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          title="Create Invoice Sequence"
          size="lg"
        >
          <InvoiceSequenceForm
            formData={formData}
            onInputChange={handleInputChange}
            templates={templates}
            onApplyTemplate={applyTemplate}
            previewNumber={previewNumber}
            resetFrequencyOptions={resetFrequencyOptions}
            onSubmit={createSequence}
            onCancel={() => setShowCreateModal(false)}
            loading={loading}
            isEdit={false}
          />
        </Modal>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <Modal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          title="Edit Invoice Sequence"
          size="lg"
        >
          <InvoiceSequenceForm
            formData={formData}
            onInputChange={handleInputChange}
            templates={templates}
            onApplyTemplate={applyTemplate}
            previewNumber={previewNumber}
            resetFrequencyOptions={resetFrequencyOptions}
            onSubmit={updateSequence}
            onCancel={() => setShowEditModal(false)}
            loading={loading}
            isEdit={true}
          />
        </Modal>
      )}
    </div>
  );
}

// Form component for creating/editing sequences
function InvoiceSequenceForm({
  formData,
  onInputChange,
  templates,
  onApplyTemplate,
  previewNumber,
  resetFrequencyOptions,
  onSubmit,
  onCancel,
  loading,
  isEdit
}) {
  return (
    <div className="space-y-6">
      {/* Templates */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Quick Templates
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {templates.map((template, index) => (
            <button
              key={index}
              type="button"
              onClick={() => onApplyTemplate(template)}
              className="p-3 text-left border rounded-md hover:bg-gray-50 transition-colors"
            >
              <div className="font-medium text-sm">{template.name}</div>
              <div className="text-xs text-gray-500 font-mono">{template.example}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Form Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Prefix (max 16 chars)
          </label>
          <Input
            value={formData.prefix}
            onChange={(e) => onInputChange('prefix', e.target.value)}
            placeholder="INV"
            maxLength={16}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Separator
          </label>
          <Input
            value={formData.separator}
            onChange={(e) => onInputChange('separator', e.target.value)}
            placeholder="-"
            maxLength={5}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Format Template
        </label>
        <Input
          value={formData.format}
          onChange={(e) => onInputChange('format', e.target.value)}
          placeholder="{prefix}{separator}{year}{separator}{number:4}"
          className="font-mono text-sm"
        />
        <p className="text-xs text-gray-500 mt-1">
          Available tokens: {'{prefix}'}, {'{year}'}, {'{short_year}'}, {'{month}'}, {'{day}'}, {'{separator}'}, {'{number:X}'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Reset Frequency
          </label>
          <Select
            value={formData.reset_frequency}
            onChange={(e) => onInputChange('reset_frequency', e.target.value)}
          >
            {resetFrequencyOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Starting Number
          </label>
          <Input
            type="number"
            value={formData.start_number}
            onChange={(e) => onInputChange('start_number', parseInt(e.target.value) || 1)}
            min={1}
          />
        </div>
      </div>

      <div className="flex items-center">
        <input
          type="checkbox"
          id="allowManualOverride"
          checked={formData.allow_manual_override}
          onChange={(e) => onInputChange('allow_manual_override', e.target.checked)}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
        />
        <label htmlFor="allowManualOverride" className="ml-2 text-sm text-gray-700">
          Allow manual invoice number override
        </label>
      </div>

      {/* Preview */}
      {previewNumber && (
        <div className="bg-blue-50 p-3 rounded-md">
          <h4 className="text-sm font-medium text-blue-900 mb-1">Preview</h4>
          <p className="text-lg font-mono font-bold text-blue-900">{previewNumber}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={onSubmit} disabled={loading}>
          {loading ? 'Saving...' : (isEdit ? 'Update Sequence' : 'Create Sequence')}
        </Button>
      </div>
    </div>
  );
}
