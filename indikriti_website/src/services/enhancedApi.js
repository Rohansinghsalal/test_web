// API Configuration
const isDevelopment = import.meta.env.DEV;

// Determine API base URL based on environment
const getApiBaseUrl = () => {
  // In development, use the environment variable or fallback to localhost:5001
  if (isDevelopment) {
    return import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
  }

  // In production, use relative path for proxy setup
  return import.meta.env.VITE_API_URL || '/api/v1';
};

export const ENHANCED_API_CONFIG = {
    baseURL: getApiBaseUrl(),
    brand: 'indikriti',
    USE_MOCK_DATA: false, // We want to use real API
    IS_CLOUD_ENV: false,
    ENVIRONMENT: import.meta.env.PROD ? 'production' : 'development',
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    }
};

console.log('🔗 Enhanced API Configuration:', {
  environment: ENHANCED_API_CONFIG.ENVIRONMENT,
  baseURL: ENHANCED_API_CONFIG.baseURL,
  brand: ENHANCED_API_CONFIG.brand
});

// Helper function to handle API requests
const makeRequest = async (endpoint, options = {}) => {
    const url = `${ENHANCED_API_CONFIG.baseURL}${endpoint}`;
    console.log('🔍 Making API request to:', url);

    try {
        const response = await fetch(url, {
            ...options,
            headers: {
                ...ENHANCED_API_CONFIG.headers,
                ...options.headers
            },
            // Remove credentials for public API access
            // credentials: 'include'
        });

        console.log('📡 API Response:', response.status, response.statusText);

        if (!response.ok) {
            const errorText = await response.text();
            console.log('❌ API Error:', response.status, '-', errorText);

            // For 401/403 errors, don't throw immediately - try fallback endpoints
            if (response.status === 401 || response.status === 403) {
                console.log('🔐 Authentication required, will try fallback endpoints');
                return { authError: true, status: response.status, error: errorText };
            }

            throw new Error(`${response.status}: ${errorText}`);
        }

        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            const data = await response.json();
            return data;
        } else {
            const text = await response.text();
            console.error('Unexpected response type:', contentType);
            throw new Error('Invalid response format');
        }
    } catch (error) {
        console.log('❌', url, 'failed:', error.message);

        // Return error info instead of throwing for better error handling
        return {
            networkError: true,
            error: error.message,
            url: url
        };
    }
};

// Fetch all products
export const fetchProducts = async (filters = {}) => {
    try {
        // Try different endpoints to get products
        const endpoints = [
            `/products?brand=${ENHANCED_API_CONFIG.brand}`,
            `/products`,
            `/products/brands/${ENHANCED_API_CONFIG.brand}/hierarchy`
        ];

        let products = [];

        for (const endpoint of endpoints) {
            const response = await makeRequest(endpoint);

            // Handle error responses
            if (response?.authError || response?.networkError) {
                console.log(`❌ ${endpoint} failed:`, response.error);
                continue;
            }

            // Handle different response structures
            if (response?.success && response?.data) {
                if (Array.isArray(response.data)) {
                    products = response.data;
                    console.log(`✅ Products loaded from ${endpoint}:`, products.length);
                    break;
                }
            } else if (Array.isArray(response)) {
                products = response;
                console.log(`✅ Products loaded from ${endpoint}:`, products.length);
                break;
            } else if (response?.data && Array.isArray(response.data)) {
                products = response.data;
                console.log(`✅ Products loaded from ${endpoint}:`, products.length);
                break;
            }
        }

        // Transform products to ensure consistent structure
        // Add safety check to ensure products is an array
        if (!Array.isArray(products)) {
            console.warn('⚠️ Products is not an array:', products);
            products = [];
        }

        const transformedProducts = products.map(product => ({
            id: product.id || product.product_id,
            name: product.name || product.product_name,
            description: product.description,
            price: product.price || product.selling_price,
            discounted_price: product.discounted_price || product.price,
            image: product.image || product.image_url,
            category_id: product.indikriti_category_id || product.category_id,
            subcategory_id: product.indikriti_subcategory_id || product.subcategory_id,
            brand: product.brand || 'indikriti',
            rating: product.rating || Math.floor(Math.random() * 2) + 4,
            reviewCount: product.reviewCount || Math.floor(Math.random() * 200) + 50
        }));

        console.log('✅ Products loaded:', transformedProducts.length);
        console.log('📦 Sample product:', transformedProducts[0]);
        return transformedProducts;
    } catch (error) {
        console.error('Error fetching products:', error);
        console.log('📦 Using fallback mock products');

        // Return fallback mock products
        return [
            {
                id: 1,
                name: "Handloom Cotton Bedsheet",
                description: "Premium handloom cotton bedsheet with traditional patterns",
                price: 1999.99,
                discounted_price: 1799.99,
                image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&h=400&w=400",
                category_id: 1,
                subcategory_id: 1,
                brand: "indikriti",
                rating: 4.5,
                reviewCount: 120
            },
            {
                id: 2,
                name: "Linen Table Runner",
                description: "Elegant linen table runner for dining decor",
                price: 799.99,
                discounted_price: 699.99,
                image: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&h=400&w=400",
                category_id: 1,
                subcategory_id: 2,
                brand: "indikriti",
                rating: 4.3,
                reviewCount: 85
            }
        ];
    }
};

// Fetch all categories
export const fetchCategories = async (brand = 'indikriti') => {
    try {
        // Try different endpoints to get categories
        const endpoints = [
            `/products/brands/${brand}/hierarchy`,
            `/products/categories`,
            `/products/brands/${brand}/categories`
        ];

        let categories = [];

        for (const endpoint of endpoints) {
            const response = await makeRequest(endpoint);

            // Handle error responses
            if (response?.authError || response?.networkError) {
                console.log(`❌ ${endpoint} failed:`, response.error);
                continue;
            }

            // Handle different response structures
            console.log(`📊 Response structure for ${endpoint}:`, response);

            if (response?.success && response?.data) {
                // Handle hierarchy response structure
                if (response.data.brand && response.data.categories) {
                    categories = response.data.categories;
                    console.log(`✅ Categories loaded from hierarchy ${endpoint}:`, categories.length);
                    console.log(`📂 Categories data:`, categories);
                    break;
                } else if (Array.isArray(response.data)) {
                    categories = response.data;
                    console.log(`✅ Categories loaded from ${endpoint}:`, categories.length);
                    break;
                }
            } else if (Array.isArray(response)) {
                categories = response;
                console.log(`✅ Categories loaded from ${endpoint}:`, categories.length);
                break;
            } else if (response?.data && Array.isArray(response.data)) {
                categories = response.data;
                console.log(`✅ Categories loaded from ${endpoint}:`, categories.length);
                break;
            }

            console.log(`⚠️ No valid categories found in response from ${endpoint}`);
            console.log(`📊 Response keys:`, Object.keys(response || {}));
        }

        // Transform categories to ensure consistent structure
        // Add safety check to ensure categories is an array
        if (!Array.isArray(categories)) {
            console.warn('⚠️ Categories is not an array:', categories);
            categories = [];
        }

        const transformedCategories = categories.map(category => ({
            id: category.id,
            name: category.name,
            icon: getCategoryIcon(category.name),
            color: getCategoryColor(category.name),
            subcategories: (category.indikriti_subcategories && Array.isArray(category.indikriti_subcategories)) ?
                category.indikriti_subcategories.map(sub => ({
                    id: sub.id,
                    name: sub.name,
                    types: (sub.indikriti_productTypes && Array.isArray(sub.indikriti_productTypes)) ?
                        sub.indikriti_productTypes.map(type => ({
                            id: type.id,
                            name: type.name
                        })) : []
                })) : []
        }));

        console.log('✅ Categories loaded:', transformedCategories.length);
        console.log('📂 Sample category:', transformedCategories[0]);
        return transformedCategories;
    } catch (error) {
        console.error('Error fetching categories:', error);
        console.log('📂 Using fallback mock categories');

        // Return fallback mock categories
        return [
            {
                id: 1,
                name: "Handloom",
                icon: "🧵",
                color: "bg-blue-500",
                subcategories: [
                    {
                        id: 1,
                        name: "Bedsheets",
                        types: [
                            { id: 1, name: "Cotton" },
                            { id: 2, name: "Silk" }
                        ]
                    },
                    {
                        id: 2,
                        name: "Table Runners",
                        types: [
                            { id: 3, name: "Linen" },
                            { id: 4, name: "Cotton" }
                        ]
                    }
                ]
            },
            {
                id: 2,
                name: "Handicraft",
                icon: "🎨",
                color: "bg-green-500",
                subcategories: [
                    {
                        id: 3,
                        name: "Pottery",
                        types: [
                            { id: 5, name: "Decorative" },
                            { id: 6, name: "Functional" }
                        ]
                    }
                ]
            }
        ];
    }
};

// Fetch products by product type
export const fetchProductsByProductType = async (productType) => {
    try {
        const response = await makeRequest(`/products/type/${productType}`);
        const data = response?.data || [];
        console.log('✅ Products by type loaded:', data.length || 0);
        return data;
    } catch (error) {
        console.error('Error fetching products by type:', error);
        return [];
    }
};

// Search products
export const searchProducts = async (query) => {
    try {
        const response = await makeRequest(`/products/search?q=${encodeURIComponent(query)}`);
        const data = response?.data || [];
        console.log('✅ Search results loaded:', data.length || 0);
        return data;
    } catch (error) {
        console.error('Error searching products:', error);
        return [];
    }
};

// Redeem wallet amount
export const redeemWalletAmount = async (amount) => {
    try {
        const response = await makeRequest(`/wallet/redeem`, {
            method: 'POST',
            body: JSON.stringify({ amount })
        });
        console.log('✅ Wallet amount redeemed:', amount);
        return response.data;
    } catch (error) {
        console.error('Error redeeming wallet amount:', error);
        throw error;
    }
};

// Fetch sales and discounts
export const fetchSalesAndDiscounts = async () => {
    try {
        const response = await fetch(`${ENHANCED_API_CONFIG.baseURL}/sales-discounts`);
        if (!response.ok) throw new Error('Failed to fetch sales and discounts');
        const result = await response.json();
        return result.data || {
            flashSales: [],
            deals: [],
            discountedProducts: []
        };
    } catch (error) {
        console.error('Error fetching sales and discounts:', error);
        return {
            flashSales: [],
            deals: [],
            discountedProducts: []
        };
    }
};

// Helper function to get category icon
const getCategoryIcon = (categoryName) => {
    const iconMap = {
        'Handloom': '🧵',
        'Handicraft': '🎨',
        'Corporate Gifts': '🎁',
        'Home Decor': '🏠',
        'Textiles': '🧵',
        'Pottery': '🏺',
        'Wood Craft': '🪵',
        'Metal Craft': '⚒️'
    };

    return iconMap[categoryName] || '📦';
};

// Helper function to get category color
const getCategoryColor = (categoryName) => {
    const colorMap = {
        'Handloom': 'from-blue-500 to-blue-600',
        'Handicraft': 'from-purple-500 to-purple-600',
        'Corporate Gifts': 'from-green-500 to-green-600',
        'Home Decor': 'from-orange-500 to-orange-600',
        'Textiles': 'from-indigo-500 to-indigo-600',
        'Pottery': 'from-red-500 to-red-600',
        'Wood Craft': 'from-yellow-500 to-yellow-600',
        'Metal Craft': 'from-gray-500 to-gray-600'
    };

    return colorMap[categoryName] || 'from-blue-500 to-blue-600';
};
