/**
 * Delivery Options Modal Component
 * Handles home delivery configuration for POS transactions
 */

import React, { useState, useEffect } from 'react';
import { FiTruck, FiCalendar, FiClock, FiMapPin, FiDollarSign } from 'react-icons/fi';
import { Modal, Button, Input, Select, TextArea } from '../ui';

export default function DeliveryOptionsModal({ isOpen, onClose, onSubmit, initialOptions = {} }) {
  const [deliveryOptions, setDeliveryOptions] = useState({
    isHomeDelivery: false,
    deliveryDate: '',
    deliveryTime: '',
    deliveryAddress: '',
    deliveryCharge: 0,
    deliveryNotes: '',
    ...initialOptions
  });

  const [errors, setErrors] = useState({});

  // Delivery time slots
  const timeSlots = [
    '9:00 AM - 11:00 AM',
    '11:00 AM - 1:00 PM',
    '1:00 PM - 3:00 PM',
    '3:00 PM - 5:00 PM',
    '5:00 PM - 7:00 PM',
    '7:00 PM - 9:00 PM'
  ];

  // Delivery charge rates based on distance/area
  const deliveryCharges = [
    { label: 'Local (0-5 km)', value: 50 },
    { label: 'City (5-15 km)', value: 100 },
    { label: 'Outskirts (15-25 km)', value: 150 },
    { label: 'Express Delivery', value: 200 }
  ];

  useEffect(() => {
    setDeliveryOptions({
      isHomeDelivery: false,
      deliveryDate: '',
      deliveryTime: '',
      deliveryAddress: '',
      deliveryCharge: 0,
      deliveryNotes: '',
      ...initialOptions
    });
  }, [initialOptions]);

  const validateForm = () => {
    const newErrors = {};

    if (deliveryOptions.isHomeDelivery) {
      if (!deliveryOptions.deliveryDate) {
        newErrors.deliveryDate = 'Delivery date is required';
      } else {
        const selectedDate = new Date(deliveryOptions.deliveryDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (selectedDate < today) {
          newErrors.deliveryDate = 'Delivery date cannot be in the past';
        }
      }

      if (!deliveryOptions.deliveryTime) {
        newErrors.deliveryTime = 'Delivery time slot is required';
      }

      if (!deliveryOptions.deliveryAddress.trim()) {
        newErrors.deliveryAddress = 'Delivery address is required';
      }

      if (deliveryOptions.deliveryCharge < 0) {
        newErrors.deliveryCharge = 'Delivery charge cannot be negative';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      onSubmit(deliveryOptions);
    }
  };

  const handleInputChange = (field, value) => {
    setDeliveryOptions(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleDeliveryChargeSelect = (charge) => {
    handleInputChange('deliveryCharge', charge);
  };

  // Get minimum date (today)
  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  // Get maximum date (30 days from now)
  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);
    return maxDate.toISOString().split('T')[0];
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delivery Options"
      size="lg"
    >
      <div className="space-y-6">
        {/* Home Delivery Toggle */}
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            id="homeDelivery"
            checked={deliveryOptions.isHomeDelivery}
            onChange={(e) => handleInputChange('isHomeDelivery', e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="homeDelivery" className="flex items-center text-sm font-medium text-gray-700">
            <FiTruck className="mr-2" />
            Enable Home Delivery
          </label>
        </div>

        {deliveryOptions.isHomeDelivery && (
          <div className="space-y-4 pl-7 border-l-2 border-blue-200">
            {/* Delivery Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <FiCalendar className="inline mr-1" />
                Delivery Date *
              </label>
              <Input
                type="date"
                value={deliveryOptions.deliveryDate}
                onChange={(e) => handleInputChange('deliveryDate', e.target.value)}
                min={getMinDate()}
                max={getMaxDate()}
                error={errors.deliveryDate}
              />
              {errors.deliveryDate && (
                <p className="text-red-500 text-xs mt-1">{errors.deliveryDate}</p>
              )}
            </div>

            {/* Delivery Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <FiClock className="inline mr-1" />
                Delivery Time Slot *
              </label>
              <Select
                value={deliveryOptions.deliveryTime}
                onChange={(e) => handleInputChange('deliveryTime', e.target.value)}
                placeholder="Select time slot"
                error={errors.deliveryTime}
              >
                {timeSlots.map(slot => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </Select>
              {errors.deliveryTime && (
                <p className="text-red-500 text-xs mt-1">{errors.deliveryTime}</p>
              )}
            </div>

            {/* Delivery Address */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <FiMapPin className="inline mr-1" />
                Delivery Address *
              </label>
              <TextArea
                value={deliveryOptions.deliveryAddress}
                onChange={(e) => handleInputChange('deliveryAddress', e.target.value)}
                placeholder="Enter complete delivery address with landmarks"
                rows={3}
                error={errors.deliveryAddress}
              />
              {errors.deliveryAddress && (
                <p className="text-red-500 text-xs mt-1">{errors.deliveryAddress}</p>
              )}
            </div>

            {/* Delivery Charge */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <FiDollarSign className="inline mr-1" />
                Delivery Charge
              </label>
              
              {/* Quick charge selection */}
              <div className="grid grid-cols-2 gap-2 mb-2">
                {deliveryCharges.map(charge => (
                  <button
                    key={charge.label}
                    type="button"
                    onClick={() => handleDeliveryChargeSelect(charge.value)}
                    className={`p-2 text-xs border rounded-md text-center transition-colors ${
                      deliveryOptions.deliveryCharge === charge.value
                        ? 'bg-blue-100 border-blue-500 text-blue-700'
                        : 'bg-gray-50 border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <div className="font-medium">{charge.label}</div>
                    <div>₹{charge.value}</div>
                  </button>
                ))}
              </div>

              {/* Custom charge input */}
              <Input
                type="number"
                value={deliveryOptions.deliveryCharge}
                onChange={(e) => handleInputChange('deliveryCharge', parseFloat(e.target.value) || 0)}
                placeholder="Custom delivery charge"
                min="0"
                step="0.01"
                error={errors.deliveryCharge}
              />
              {errors.deliveryCharge && (
                <p className="text-red-500 text-xs mt-1">{errors.deliveryCharge}</p>
              )}
            </div>

            {/* Delivery Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Special Instructions
              </label>
              <TextArea
                value={deliveryOptions.deliveryNotes}
                onChange={(e) => handleInputChange('deliveryNotes', e.target.value)}
                placeholder="Any special delivery instructions (optional)"
                rows={2}
              />
            </div>

            {/* Delivery Summary */}
            <div className="bg-blue-50 p-3 rounded-md">
              <h4 className="text-sm font-medium text-blue-900 mb-2">Delivery Summary</h4>
              <div className="text-xs text-blue-800 space-y-1">
                <div>Date: {deliveryOptions.deliveryDate || 'Not selected'}</div>
                <div>Time: {deliveryOptions.deliveryTime || 'Not selected'}</div>
                <div>Charge: ₹{deliveryOptions.deliveryCharge.toFixed(2)}</div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
          >
            {deliveryOptions.isHomeDelivery ? 'Save Delivery Options' : 'Continue without Delivery'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
