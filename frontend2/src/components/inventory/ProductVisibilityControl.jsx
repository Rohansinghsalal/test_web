/**
 * Product Visibility Control Component
 * Manages product visibility settings for website and POS
 */

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { FiEye, FiEyeOff, FiMonitor, FiShoppingCart, FiSearch, FiFilter, FiToggleLeft, FiToggleRight } from 'react-icons/fi';
import { Card, Button, Input, Select } from '../ui';
import { formatProductPrice } from '../../utils/priceUtils';

export default function ProductVisibilityControl() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });

  const brands = [
    { value: '', label: 'All Brands' },
    { value: 'indikriti', label: 'Indikriti' },
    { value: 'winsomeLane', label: 'Winsome Lane' }
  ];

  const visibilityFilters = [
    { value: '', label: 'All Products' },
    { value: 'website_visible', label: 'Visible on Website' },
    { value: 'website_hidden', label: 'Hidden from Website' },
    { value: 'pos_visible', label: 'Visible in POS' },
    { value: 'pos_hidden', label: 'Hidden from POS' },
    { value: 'both_visible', label: 'Visible Everywhere' },
    { value: 'both_hidden', label: 'Hidden Everywhere' }
  ];

  useEffect(() => {
    fetchProducts();
  }, [pagination.page, brandFilter, visibilityFilter, searchTerm]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        ...(brandFilter && { brand: brandFilter }),
        ...(searchTerm && { search: searchTerm })
      });

      const response = await fetch(`${API_BASE_URL}/inventory/products?${params}`);
      
      if (response.ok) {
        const data = await response.json();
        let filteredProducts = data.data.products || [];

        // Apply visibility filter
        if (visibilityFilter) {
          filteredProducts = filteredProducts.filter(product => {
            switch (visibilityFilter) {
              case 'website_visible':
                return product.is_visible_on_website;
              case 'website_hidden':
                return !product.is_visible_on_website;
              case 'pos_visible':
                return product.is_visible_in_pos;
              case 'pos_hidden':
                return !product.is_visible_in_pos;
              case 'both_visible':
                return product.is_visible_on_website && product.is_visible_in_pos;
              case 'both_hidden':
                return !product.is_visible_on_website && !product.is_visible_in_pos;
              default:
                return true;
            }
          });
        }

        setProducts(filteredProducts);
        setPagination(prev => ({
          ...prev,
          total: data.data.pagination?.totalProducts || filteredProducts.length,
          totalPages: data.data.pagination?.totalPages || Math.ceil(filteredProducts.length / pagination.limit)
        }));
      } else {
        toast.error('Failed to fetch products');
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Error loading products');
    } finally {
      setLoading(false);
    }
  };

  const updateProductVisibility = async (productId, field, value) => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/inventory/products/${productId}/visibility`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ [field]: value })
      });

      if (response.ok) {
        toast.success('Product visibility updated successfully');
        
        // Update local state
        setProducts(products.map(product =>
          product.id === productId
            ? { ...product, [field]: value }
            : product
        ));
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to update product visibility');
      }
    } catch (error) {
      console.error('Error updating product visibility:', error);
      toast.error('Error updating product visibility');
    }
  };

  const bulkUpdateVisibility = async (productIds, updates) => {
    try {
      const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
      const response = await fetch(`${API_BASE_URL}/inventory/products/bulk-visibility`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ product_ids: productIds, updates })
      });

      if (response.ok) {
        toast.success(`Updated visibility for ${productIds.length} products`);
        fetchProducts();
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to update product visibility');
      }
    } catch (error) {
      console.error('Error updating product visibility:', error);
      toast.error('Error updating product visibility');
    }
  };

  const getVisibilityStatus = (product) => {
    if (product.is_visible_on_website && product.is_visible_in_pos) {
      return { text: 'Visible Everywhere', color: 'text-green-600 bg-green-100' };
    } else if (!product.is_visible_on_website && !product.is_visible_in_pos) {
      return { text: 'Hidden Everywhere', color: 'text-red-600 bg-red-100' };
    } else if (product.is_visible_on_website) {
      return { text: 'Website Only', color: 'text-blue-600 bg-blue-100' };
    } else if (product.is_visible_in_pos) {
      return { text: 'POS Only', color: 'text-orange-600 bg-orange-100' };
    }
    return { text: 'Unknown', color: 'text-gray-600 bg-gray-100' };
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handleSearch = (value) => {
    setSearchTerm(value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleBrandFilter = (value) => {
    setBrandFilter(value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleVisibilityFilter = (value) => {
    setVisibilityFilter(value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Product Visibility Control</h1>
        <Button onClick={fetchProducts} disabled={loading}>
          <FiEye className="mr-2" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Products
            </label>
            <Input
              placeholder="Search by name or SKU..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              icon={<FiSearch />}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Brand Filter
            </label>
            <Select
              value={brandFilter}
              onChange={(e) => handleBrandFilter(e.target.value)}
            >
              {brands.map(brand => (
                <option key={brand.value} value={brand.value}>
                  {brand.label}
                </option>
              ))}
            </Select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Visibility Filter
            </label>
            <Select
              value={visibilityFilter}
              onChange={(e) => handleVisibilityFilter(e.target.value)}
            >
              {visibilityFilters.map(filter => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </Select>
          </div>
          
          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setBrandFilter('');
                setVisibilityFilter('');
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
            >
              <FiFilter className="mr-2" />
              Clear Filters
            </Button>
          </div>
        </div>
      </Card>

      {/* Products Table */}
      <Card title="Product Visibility Settings">
        {loading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2">Loading products...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Website
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    POS
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {products.map((product) => {
                  const visibilityStatus = getVisibilityStatus(product);
                  return (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{product.name}</div>
                          <div className="text-sm text-gray-500">{product.sku}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatProductPrice(product)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-sm font-medium ${
                          product.stock_quantity <= 0 ? 'text-red-600' : 
                          product.stock_quantity <= 10 ? 'text-orange-600' : 'text-green-600'
                        }`}>
                          {product.stock_quantity}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${visibilityStatus.color}`}>
                          {visibilityStatus.text}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => updateProductVisibility(product.id, 'is_visible_on_website', !product.is_visible_on_website)}
                          className={`flex items-center space-x-2 px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                            product.is_visible_on_website
                              ? 'bg-green-100 text-green-800 hover:bg-green-200'
                              : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          }`}
                        >
                          {product.is_visible_on_website ? (
                            <>
                              <FiEye className="w-4 h-4" />
                              <span>Visible</span>
                            </>
                          ) : (
                            <>
                              <FiEyeOff className="w-4 h-4" />
                              <span>Hidden</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => updateProductVisibility(product.id, 'is_visible_in_pos', !product.is_visible_in_pos)}
                          className={`flex items-center space-x-2 px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                            product.is_visible_in_pos
                              ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                              : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          }`}
                        >
                          {product.is_visible_in_pos ? (
                            <>
                              <FiShoppingCart className="w-4 h-4" />
                              <span>Visible</span>
                            </>
                          ) : (
                            <>
                              <FiEyeOff className="w-4 h-4" />
                              <span>Hidden</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {products.length === 0 && !loading && (
              <div className="text-center py-8 text-gray-500">
                No products found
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
    </div>
  );
}
