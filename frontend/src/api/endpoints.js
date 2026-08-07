/**
 * Centralized API endpoints definition grouped by module.
 */

const API_PREFIX = "/api";

export const ENDPOINTS = {
  auth: {
    signup: {
      method: "POST",
      path: `${API_PREFIX}/auth/signup`,
      description: "Register a new user",
      requiresAuth: false,
    },
    login: {
      method: "POST",
      path: `${API_PREFIX}/auth/login`,
      description: "Login user",
      requiresAuth: false,
    },
    me: {
      method: "GET",
      path: `${API_PREFIX}/auth/me`,
      description: "Get current user profile",
      requiresAuth: true,
    },
    updateProfile: {
      method: "PUT",
      path: `${API_PREFIX}/auth/me`,
      description: "Update user profile",
      requiresAuth: true,
    },
    google: {
      method: "POST",
      path: `${API_PREFIX}/auth/google`,
      description: "Google authentication",
      requiresAuth: false,
    },
    forgotPassword: {
      method: "POST",
      path: `${API_PREFIX}/auth/forgot-password`,
      description: "Request password reset",
      requiresAuth: false,
    },
    resetPassword: {
      method: "POST",
      path: `${API_PREFIX}/auth/reset-password`,
      description: "Reset password with token",
      requiresAuth: false,
    },
  },

  products: {
    list: {
      method: "GET",
      path: `${API_PREFIX}/products`,
      description: "Get products list with pagination",
      requiresAuth: false,
    },
    detail: {
      method: "GET",
      path: `${API_PREFIX}/products/:id`,
      description: "Get single product details",
      requiresAuth: false,
    },
    create: {
      method: "POST",
      path: `${API_PREFIX}/admin/products`,
      description: "Create a new product",
      requiresAuth: true,
    },
    update: {
      method: "PATCH",
      path: `${API_PREFIX}/admin/products/:id`,
      description: "Update product details",
      requiresAuth: true,
    },
    delete: {
      method: "DELETE",
      path: `${API_PREFIX}/admin/products/:id`,
      description: "Delete a product",
      requiresAuth: true,
    },
    variantCreate: {
      method: "POST",
      path: `${API_PREFIX}/admin/products/:productId/variants`,
      description: "Create product variant",
      requiresAuth: true,
    },
    updateVariant: {
      method: "PATCH",
      path: `${API_PREFIX}/admin/variants/:id`,
      description: "Update product variant",
      requiresAuth: true,
    },
    deleteVariant: {
      method: "DELETE",
      path: `${API_PREFIX}/admin/variants/:id`,
      description: "Delete product variant",
      requiresAuth: true,
    },
    generateDescription: {
      method: "POST",
      path: `${API_PREFIX}/admin/products/generate-description`,
      description: "Generate product description using AI",
      requiresAuth: true,
    },
    bulkImport: {
      method: "POST",
      path: `${API_PREFIX}/admin/products/bulk-import`,
      description: "Bulk import products",
      requiresAuth: true,
    },
  },

  orders: {
    list: {
      method: "GET",
      path: `${API_PREFIX}/orders`,
      description: "Get orders list with pagination",
      requiresAuth: true,
    },
    create: {
      method: "POST",
      path: `${API_PREFIX}/orders`,
      description: "Create a new order",
      requiresAuth: true,
    },
    detail: {
      method: "GET",
      path: `${API_PREFIX}/orders/:id`,
      description: "Get single order details",
      requiresAuth: true,
    },
    cancel: {
      method: "PATCH",
      path: `${API_PREFIX}/orders/:id/cancel`,
      description: "Cancel an order",
      requiresAuth: true,
    },
    last: {
      method: "GET",
      path: `${API_PREFIX}/orders/last`,
      description: "Get last placed order",
      requiresAuth: true,
    },
    updateStatus: {
      method: "PATCH",
      path: `${API_PREFIX}/admin/orders/:id/status`,
      description: "Update order status (admin)",
      requiresAuth: true,
    },
  },

  discounts: {
    list: {
      method: "GET",
      path: `${API_PREFIX}/admin/discounts`,
      description: "Get discounts list",
      requiresAuth: true,
    },
    create: {
      method: "POST",
      path: `${API_PREFIX}/admin/discounts`,
      description: "Create a discount",
      requiresAuth: true,
    },
    update: {
      method: "PATCH",
      path: `${API_PREFIX}/admin/discounts/:id`,
      description: "Update discount",
      requiresAuth: true,
    },
    delete: {
      method: "DELETE",
      path: `${API_PREFIX}/admin/discounts/:id`,
      description: "Delete discount",
      requiresAuth: true,
    },
    validate: {
      method: "POST",
      path: `${API_PREFIX}/discounts/validate`,
      description: "Validate discount code",
      requiresAuth: true,
    },
    automatic: {
      method: "GET",
      path: `${API_PREFIX}/discounts/automatic`,
      description: "Get automatic discount",
      requiresAuth: false,
    },
  },

  categories: {
    list: {
      method: "GET",
      path: `${API_PREFIX}/admin/categories`,
      description: "Get categories list",
      requiresAuth: true,
    },
    create: {
      method: "POST",
      path: `${API_PREFIX}/admin/categories`,
      description: "Create a category",
      requiresAuth: true,
    },
    update: {
      method: "PATCH",
      path: `${API_PREFIX}/admin/categories/:id`,
      description: "Update category",
      requiresAuth: true,
    },
    delete: {
      method: "DELETE",
      path: `${API_PREFIX}/admin/categories/:id`,
      description: "Delete category",
      requiresAuth: true,
    },
  },

  users: {
    list: {
      method: "GET",
      path: `${API_PREFIX}/admin/users`,
      description: "Get users list",
      requiresAuth: true,
    },
    block: {
      method: "PATCH",
      path: `${API_PREFIX}/admin/users/:id`,
      description: "Block/unblock user",
      requiresAuth: true,
    },
  },

  reviews: {
    list: {
      method: "GET",
      path: `${API_PREFIX}/reviews`,
      description: "Get reviews list",
      requiresAuth: true,
    },
    create: {
      method: "POST",
      path: `${API_PREFIX}/reviews`,
      description: "Create a review",
      requiresAuth: true,
    },
    delete: {
      method: "DELETE",
      path: `${API_PREFIX}/reviews/:id`,
      description: "Delete a review",
      requiresAuth: true,
    },
  },

  stats: {
    get: {
      method: "GET",
      path: `${API_PREFIX}/admin/stats`,
      description: "Get admin stats",
      requiresAuth: true,
    },
  },

  images: {
    upload: {
      method: "POST",
      path: `${API_PREFIX}/admin/images`,
      description: "Upload variant image",
      requiresAuth: true,
    },
  },
};

export const buildUrl = (module, key, params = {}) => {
  const endpoint = ENDPOINTS[module]?.[key] || null;
  if (!endpoint) throw new Error(`Endpoint ${module}.${key} not found`);

  let url = endpoint.path;
  Object.keys(params).forEach((paramKey) => {
    url = url.replace(`:${paramKey}`, params[paramKey]);
  });
  return url;
};

export default ENDPOINTS;
