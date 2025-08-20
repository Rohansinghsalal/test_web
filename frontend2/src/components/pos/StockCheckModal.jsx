/**
 * Stock Check Modal Component
 * Displays stock availability for cart items before processing transaction
 */

import React, { useState, useEffect } from 'react';
import { FiCheck, FiX, FiAlertTriangle, FiPackage } from 'react-icons/fi';
import { Modal, Button } from '../ui';

export default function StockCheckModal({ isOpen, onClose, cartItems }) {
  const [stockResults, setStockResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && cartItems.length > 0) {
      checkStock();
    }
  }, [isOpen, cartItems]);

  const checkStock = async () => {
    setLoading(true);
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      
      const stockCheckItems = cartItems.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity
      }));

      const response = await fetch(`${API_BASE_URL}/pos/check-stock-enhanced`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ items: stockCheckItems })
      });

      if (response.ok) {
        const data = await response.json();
        setStockResults(data.data);
      } else {
        console.error('Failed to check stock');
      }
    } catch (error) {
      console.error('Error checking stock:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (available) => {
    if (available) {
      return <FiCheck className="text-green-500" />;
    } else {
      return <FiX className="text-red-500" />;
    }
  };

  const getStatusColor = (available) => {
    return available ? 'text-green-700 bg-green-50' : 'text-red-700 bg-red-50';
  };

  const getOverallStatus = () => {
    if (!stockResults) return null;
    
    if (stockResults.all_available) {
      return {
        icon: <FiCheck className="text-green-500" />,
        message: 'All items are available in stock',
        color: 'text-green-700 bg-green-50 border-green-200'
      };
    } else {
      return {
        icon: <FiAlertTriangle className="text-red-500" />,
        message: 'Some items have stock issues',
        color: 'text-red-700 bg-red-50 border-red-200'
      };
    }
  };

  const overallStatus = getOverallStatus();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Stock Availability Check"
      size="lg"
    >
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2">Checking stock availability...</span>
          </div>
        ) : stockResults ? (
          <>
            {/* Overall Status */}
            {overallStatus && (
              <div className={`p-3 rounded-md border ${overallStatus.color}`}>
                <div className="flex items-center">
                  {overallStatus.icon}
                  <span className="ml-2 font-medium">{overallStatus.message}</span>
                </div>
              </div>
            )}

            {/* Individual Item Status */}
            <div className="space-y-3">
              <h4 className="font-medium text-gray-900 flex items-center">
                <FiPackage className="mr-2" />
                Item-wise Stock Status
              </h4>
              
              <div className="space-y-2">
                {stockResults.items.map((item, index) => (
                  <div
                    key={item.product_id}
                    className={`p-3 rounded-md border ${getStatusColor(item.available)}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center">
                          {getStatusIcon(item.available)}
                          <h5 className="ml-2 font-medium">{item.product_name}</h5>
                        </div>
                        
                        <div className="mt-1 text-sm space-y-1">
                          <div className="flex justify-between">
                            <span>Requested Quantity:</span>
                            <span className="font-medium">{item.requested_quantity}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Available Quantity:</span>
                            <span className="font-medium">{item.available_quantity}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Stock Status:</span>
                            <span className={`font-medium capitalize ${
                              item.stock_status === 'in_stock' ? 'text-green-600' :
                              item.stock_status === 'low_stock' ? 'text-orange-600' :
                              'text-red-600'
                            }`}>
                              {item.stock_status.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                        
                        {!item.available && (
                          <div className="mt-2 p-2 bg-white rounded border">
                            <p className="text-xs font-medium text-red-600">
                              Issue: {item.reason}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stock Summary */}
            <div className="bg-gray-50 p-3 rounded-md">
              <h4 className="font-medium text-gray-900 mb-2">Summary</h4>
              <div className="text-sm text-gray-600 space-y-1">
                <div className="flex justify-between">
                  <span>Total Items:</span>
                  <span>{stockResults.items.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Available Items:</span>
                  <span className="text-green-600">
                    {stockResults.items.filter(item => item.available).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Unavailable Items:</span>
                  <span className="text-red-600">
                    {stockResults.items.filter(item => !item.available).length}
                  </span>
                </div>
              </div>
            </div>

            {/* Recommendations */}
            {!stockResults.all_available && (
              <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-md">
                <h4 className="font-medium text-yellow-800 mb-2 flex items-center">
                  <FiAlertTriangle className="mr-2" />
                  Recommendations
                </h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  {stockResults.items
                    .filter(item => !item.available)
                    .map((item, index) => (
                      <li key={index}>
                        • {item.product_name}: {
                          item.available_quantity > 0 
                            ? `Reduce quantity to ${item.available_quantity} or less`
                            : 'Remove from cart or restock item'
                        }
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No stock data available
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={onClose}
          >
            Close
          </Button>
          {stockResults && !loading && (
            <Button
              onClick={checkStock}
              variant="outline"
            >
              <FiPackage className="mr-2" />
              Recheck Stock
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
