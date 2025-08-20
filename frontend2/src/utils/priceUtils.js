/**
 * Price Utility Functions
 * Handles price formatting and conversion for consistent display across the application
 */

/**
 * Safely convert a value to a number
 * @param {string|number} value - The value to convert
 * @param {number} defaultValue - Default value if conversion fails
 * @returns {number} - Converted number
 */
export const safeParseFloat = (value, defaultValue = 0) => {
  if (value === null || value === undefined || value === '') {
    return defaultValue;
  }
  
  const parsed = parseFloat(value);
  return isNaN(parsed) ? defaultValue : parsed;
};

/**
 * Format price with currency symbol and proper decimal places
 * @param {string|number} price - Price value to format
 * @param {string} currency - Currency symbol (default: ₹)
 * @param {number} decimals - Number of decimal places (default: 2)
 * @returns {string} - Formatted price string
 */
export const formatPrice = (price, currency = '₹', decimals = 2) => {
  const numericPrice = safeParseFloat(price);
  return `${currency}${numericPrice.toFixed(decimals)}`;
};

/**
 * Format price for display in tables and lists
 * @param {object} product - Product object with price fields
 * @returns {string} - Formatted price string
 */
export const formatProductPrice = (product) => {
  const sellingPrice = safeParseFloat(product.selling_price);
  const mrp = safeParseFloat(product.mrp);
  const price = sellingPrice || mrp || 0;
  
  return formatPrice(price);
};

/**
 * Calculate discount percentage
 * @param {string|number} mrp - Maximum Retail Price
 * @param {string|number} sellingPrice - Selling Price
 * @returns {number} - Discount percentage
 */
export const calculateDiscountPercentage = (mrp, sellingPrice) => {
  const numericMrp = safeParseFloat(mrp);
  const numericSellingPrice = safeParseFloat(sellingPrice);
  
  if (numericMrp <= 0 || numericSellingPrice <= 0) {
    return 0;
  }
  
  if (numericSellingPrice >= numericMrp) {
    return 0;
  }
  
  return Math.round(((numericMrp - numericSellingPrice) / numericMrp) * 100);
};

/**
 * Format price with discount information
 * @param {object} product - Product object with price fields
 * @returns {object} - Object with formatted prices and discount info
 */
export const formatPriceWithDiscount = (product) => {
  const mrp = safeParseFloat(product.mrp);
  const sellingPrice = safeParseFloat(product.selling_price);
  const discountPercentage = calculateDiscountPercentage(mrp, sellingPrice);
  
  return {
    sellingPrice: formatPrice(sellingPrice),
    mrp: formatPrice(mrp),
    discountPercentage,
    hasDiscount: discountPercentage > 0,
    savings: formatPrice(mrp - sellingPrice)
  };
};

/**
 * Calculate total amount for multiple items
 * @param {Array} items - Array of items with price and quantity
 * @returns {number} - Total amount
 */
export const calculateTotal = (items) => {
  return items.reduce((total, item) => {
    const price = safeParseFloat(item.price || item.selling_price || item.mrp);
    const quantity = safeParseFloat(item.quantity, 1);
    return total + (price * quantity);
  }, 0);
};

/**
 * Format currency input (removes non-numeric characters except decimal)
 * @param {string} value - Input value
 * @returns {string} - Cleaned numeric string
 */
export const formatCurrencyInput = (value) => {
  // Remove all non-numeric characters except decimal point
  const cleaned = value.replace(/[^\d.]/g, '');
  
  // Ensure only one decimal point
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    return parts[0] + '.' + parts.slice(1).join('');
  }
  
  return cleaned;
};

/**
 * Validate price input
 * @param {string|number} price - Price to validate
 * @param {number} minPrice - Minimum allowed price
 * @param {number} maxPrice - Maximum allowed price
 * @returns {object} - Validation result
 */
export const validatePrice = (price, minPrice = 0, maxPrice = 999999) => {
  const numericPrice = safeParseFloat(price);
  
  if (numericPrice < minPrice) {
    return {
      isValid: false,
      error: `Price must be at least ${formatPrice(minPrice)}`
    };
  }
  
  if (numericPrice > maxPrice) {
    return {
      isValid: false,
      error: `Price cannot exceed ${formatPrice(maxPrice)}`
    };
  }
  
  return {
    isValid: true,
    value: numericPrice
  };
};

/**
 * Format number with Indian numbering system (lakhs, crores)
 * @param {string|number} number - Number to format
 * @returns {string} - Formatted number string
 */
export const formatIndianNumber = (number) => {
  const num = safeParseFloat(number);
  
  if (num >= 10000000) { // 1 crore
    return `${(num / 10000000).toFixed(2)} Cr`;
  } else if (num >= 100000) { // 1 lakh
    return `${(num / 100000).toFixed(2)} L`;
  } else if (num >= 1000) { // 1 thousand
    return `${(num / 1000).toFixed(1)}K`;
  }
  
  return num.toString();
};

/**
 * Convert price between different currencies (placeholder for future use)
 * @param {string|number} amount - Amount to convert
 * @param {string} fromCurrency - Source currency
 * @param {string} toCurrency - Target currency
 * @param {number} exchangeRate - Exchange rate
 * @returns {number} - Converted amount
 */
export const convertCurrency = (amount, fromCurrency, toCurrency, exchangeRate = 1) => {
  const numericAmount = safeParseFloat(amount);
  return numericAmount * exchangeRate;
};

export default {
  safeParseFloat,
  formatPrice,
  formatProductPrice,
  calculateDiscountPercentage,
  formatPriceWithDiscount,
  calculateTotal,
  formatCurrencyInput,
  validatePrice,
  formatIndianNumber,
  convertCurrency
};
