/**
 * Enhanced POS Transaction Component
 * Supports home delivery options, stock checking, and automatic invoice generation
 */

import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { FiShoppingCart, FiTruck, FiFileText, FiCheck, FiX, FiPlus, FiMinus } from 'react-icons/fi';
import { Card, Button, Input, Modal, Select } from '../ui';
import { formatProductPrice, safeParseFloat, calculateTotal } from '../../utils/priceUtils';
import DeliveryOptionsModal from './DeliveryOptionsModal';
import StockCheckModal from './StockCheckModal';

export default function EnhancedPOSTransaction() {
  const [products, setProducts] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    email: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [deliveryOptions, setDeliveryOptions] = useState({
    isHomeDelivery: false,
    deliveryDate: '',
    deliveryTime: '',
    deliveryAddress: '',
    deliveryCharge: 0,
    deliveryNotes: ''
  });
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [autoGenerateInvoice, setAutoGenerateInvoice] = useState(true);

  useEffect(() => {
    fetchProducts();
    fetchPaymentMethods();
  }, []);

  const fetchProducts = async () => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/pos/available-products-enhanced`);
      
      if (response.ok) {
        const data = await response.json();
        setProducts(data.data.products || []);
      } else {
        toast.error('Failed to fetch products');
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Error loading products');
    }
  };

  const fetchPaymentMethods = async () => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/pos/payment-methods`);
      
      if (response.ok) {
        const data = await response.json();
        setPaymentMethods(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching payment methods:', error);
    }
  };

  const checkStockAvailability = async (items) => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/pos/check-stock-enhanced`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ items })
      });
      
      if (response.ok) {
        const data = await response.json();
        return data.data;
      }
      return null;
    } catch (error) {
      console.error('Error checking stock:', error);
      return null;
    }
  };

  const addToCart = (product) => {
    const existingItem = cartItems.find(item => item.product_id === product.id);
    
    if (existingItem) {
      setCartItems(cartItems.map(item =>
        item.product_id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCartItems([...cartItems, {
        product_id: product.id,
        product_name: product.name,
        product_sku: product.sku,
        quantity: 1,
        unit_price: safeParseFloat(product.selling_price),
        discount_amount: 0
      }]);
    }
  };

  const updateCartItemQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }
    
    setCartItems(cartItems.map(item =>
      item.product_id === productId
        ? { ...item, quantity: newQuantity }
        : item
    ));
  };

  const removeFromCart = (productId) => {
    setCartItems(cartItems.filter(item => item.product_id !== productId));
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.quantity * item.unit_price - item.discount_amount);
    }, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const deliveryCharge = deliveryOptions.isHomeDelivery ? deliveryOptions.deliveryCharge : 0;
    return subtotal + deliveryCharge;
  };

  const handleDeliveryOptionsSubmit = (options) => {
    setDeliveryOptions(options);
    setShowDeliveryModal(false);
  };

  const handleStockCheck = async () => {
    if (cartItems.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    const stockCheckItems = cartItems.map(item => ({
      product_id: item.product_id,
      quantity: item.quantity
    }));

    const stockResult = await checkStockAvailability(stockCheckItems);
    
    if (stockResult) {
      setShowStockModal(true);
    }
  };

  const processTransaction = async () => {
    if (cartItems.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    if (!paymentMethod) {
      toast.error('Please select a payment method');
      return;
    }

    // Check stock before processing
    const stockCheckItems = cartItems.map(item => ({
      product_id: item.product_id,
      quantity: item.quantity
    }));

    const stockResult = await checkStockAvailability(stockCheckItems);
    
    if (!stockResult || !stockResult.all_available) {
      toast.error('Some items are not available in sufficient quantity');
      setShowStockModal(true);
      return;
    }

    setLoading(true);
    
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const subtotal = calculateSubtotal();
      const total = calculateTotal();
      
      const transactionData = {
        items: cartItems,
        customer_name: customer.name || 'Walk-in Customer',
        customer_phone: customer.phone,
        customer_email: customer.email,
        subtotal: subtotal,
        tax_amount: 0,
        discount_amount: 0,
        payment_method_id: paymentMethod,
        payment_amount: total,
        // Delivery options
        is_home_delivery: deliveryOptions.isHomeDelivery,
        delivery_date: deliveryOptions.deliveryDate,
        delivery_time: deliveryOptions.deliveryTime,
        delivery_address: deliveryOptions.deliveryAddress,
        delivery_charge: deliveryOptions.deliveryCharge,
        delivery_notes: deliveryOptions.deliveryNotes,
        // Invoice options
        auto_generate_invoice: autoGenerateInvoice
      };

      const response = await fetch(`${API_BASE_URL}/pos/process-transaction-enhanced`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(transactionData)
      });

      if (response.ok) {
        const result = await response.json();
        toast.success('Transaction processed successfully!');
        
        // Show transaction details
        console.log('Transaction result:', result.data);
        
        // Reset form
        setCartItems([]);
        setCustomer({ name: '', phone: '', email: '' });
        setDeliveryOptions({
          isHomeDelivery: false,
          deliveryDate: '',
          deliveryTime: '',
          deliveryAddress: '',
          deliveryCharge: 0,
          deliveryNotes: ''
        });
        
        // Show invoice if generated
        if (result.data.invoice) {
          toast.success(`Invoice ${result.data.invoice.invoice_number} generated!`);
        }
        
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Transaction failed');
      }
    } catch (error) {
      console.error('Error processing transaction:', error);
      toast.error('Error processing transaction');
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter(product =>
    product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Products Section */}
      <div className="lg:col-span-2 space-y-4">
        <Card title="Products">
          <div className="space-y-4">
            <Input
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto">
              {filteredProducts.map(product => (
                <div key={product.id} className="border rounded-lg p-3 hover:bg-gray-50">
                  <h4 className="font-medium text-gray-900">{product.name}</h4>
                  <p className="text-sm text-gray-500">{product.sku}</p>
                  <p className="text-sm font-medium text-green-600">
                    {formatProductPrice(product)}
                  </p>
                  <p className="text-xs text-gray-500">Stock: {product.stock_quantity}</p>
                  <Button
                    size="sm"
                    className="mt-2 w-full"
                    onClick={() => addToCart(product)}
                    disabled={product.stock_quantity <= 0}
                  >
                    <FiPlus className="mr-1" />
                    Add to Cart
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Cart and Checkout Section */}
      <div className="space-y-4">
        {/* Customer Information */}
        <Card title="Customer Information">
          <div className="space-y-3">
            <Input
              placeholder="Customer Name"
              value={customer.name}
              onChange={(e) => setCustomer({...customer, name: e.target.value})}
            />
            <Input
              placeholder="Phone Number"
              value={customer.phone}
              onChange={(e) => setCustomer({...customer, phone: e.target.value})}
            />
            <Input
              placeholder="Email (Optional)"
              value={customer.email}
              onChange={(e) => setCustomer({...customer, email: e.target.value})}
            />
          </div>
        </Card>

        {/* Cart Items */}
        <Card title="Cart Items">
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {cartItems.map(item => (
              <div key={item.product_id} className="flex items-center justify-between p-2 border rounded">
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.product_name}</p>
                  <p className="text-xs text-gray-500">₹{item.unit_price.toFixed(2)} each</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateCartItemQuantity(item.product_id, item.quantity - 1)}
                  >
                    <FiMinus />
                  </Button>
                  <span className="text-sm font-medium">{item.quantity}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateCartItemQuantity(item.product_id, item.quantity + 1)}
                  >
                    <FiPlus />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => removeFromCart(item.product_id)}
                  >
                    <FiX />
                  </Button>
                </div>
              </div>
            ))}
            
            {cartItems.length === 0 && (
              <p className="text-center text-gray-500 py-4">Cart is empty</p>
            )}
          </div>
        </Card>

        {/* Order Summary */}
        <Card title="Order Summary">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>₹{calculateSubtotal().toFixed(2)}</span>
            </div>
            {deliveryOptions.isHomeDelivery && (
              <div className="flex justify-between">
                <span>Delivery Charge:</span>
                <span>₹{deliveryOptions.deliveryCharge.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold border-t pt-2">
              <span>Total:</span>
              <span>₹{calculateTotal().toFixed(2)}</span>
            </div>
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="space-y-2">
          <Button
            className="w-full"
            variant="outline"
            onClick={() => setShowDeliveryModal(true)}
          >
            <FiTruck className="mr-2" />
            {deliveryOptions.isHomeDelivery ? 'Edit Delivery' : 'Add Delivery'}
          </Button>
          
          <Button
            className="w-full"
            variant="outline"
            onClick={handleStockCheck}
          >
            <FiCheck className="mr-2" />
            Check Stock
          </Button>
          
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="autoInvoice"
              checked={autoGenerateInvoice}
              onChange={(e) => setAutoGenerateInvoice(e.target.checked)}
            />
            <label htmlFor="autoInvoice" className="text-sm">
              Auto-generate invoice
            </label>
          </div>
          
          <Select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            placeholder="Select Payment Method"
          >
            {paymentMethods.map(method => (
              <option key={method.id} value={method.id}>
                {method.name}
              </option>
            ))}
          </Select>
          
          <Button
            className="w-full"
            onClick={processTransaction}
            disabled={loading || cartItems.length === 0}
          >
            <FiShoppingCart className="mr-2" />
            {loading ? 'Processing...' : 'Process Transaction'}
          </Button>
        </div>
      </div>

      {/* Modals */}
      {showDeliveryModal && (
        <DeliveryOptionsModal
          isOpen={showDeliveryModal}
          onClose={() => setShowDeliveryModal(false)}
          onSubmit={handleDeliveryOptionsSubmit}
          initialOptions={deliveryOptions}
        />
      )}
      
      {showStockModal && (
        <StockCheckModal
          isOpen={showStockModal}
          onClose={() => setShowStockModal(false)}
          cartItems={cartItems}
        />
      )}
    </div>
  );
}
