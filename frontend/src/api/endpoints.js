/**
 * Centralized API endpoints definition grouped by module.
 */

export const ENDPOINTS = {
  auth: {
    signup: {
      method: "POST",
      path: `/auth/signup`,
      description: "Register a new user",
      requiresAuth: false,
    },
    login: {
      method: "POST",
      path: `/auth/login`,
      description: "Login user",
      requiresAuth: false,
    },
    me: {
      method: "GET",
      path: `/auth/me`,
      description: "Get current user profile",
      requiresAuth: true,
    },
    updateProfile: {
      method: "PUT",
      path: `/auth/me`,
      description: "Update user profile",
      requiresAuth: true,
    },
    google: {
      method: "POST",
      path: `/auth/google`,
      description: "Google authentication",
      requiresAuth: false,
    },
    forgotPassword: {
      method: "POST",
      path: `/auth/forgot-password`,
      description: "Request password reset",
      requiresAuth: false,
    },
    resetPassword: {
      method: "POST",
      path: `/auth/reset-password`,
      description: "Reset password with token",
      requiresAuth: false,
    },
  },

  dashboard: {
    kpis: {
      method: "GET",
      path: `/admin/dashboard/kpis`,
      description: "Get dashboard KPIs and revenue chart",
      requiresAuth: true,
    },
    weeklystats: {
      method: "GET",
      path: `/admin/dashboard/weeklystats`,
      description: "Get dashboard weekly statistics",
      requiresAuth: true,
    },
    recent: {
      method: "GET",
      path: `/admin/dashboard/recentstats`,
      description: "Get dashboard recent activity",
      requiresAuth: true,
    },
  },

  products: {
    summary: {
      method: "GET",
      path: `/admin/products/summary`,
      description: "Get product summary cards",
      requiresAuth: true,
    },
    list: {
      method: "GET",
      path: `/products`,
      description: "Get products list with pagination",
      requiresAuth: false,
    },
    detail: {
      method: "GET",
      path: `/products/:id`,
      description: "Get single product details",
      requiresAuth: false,
    },
    create: {
      method: "POST",
      path: `/admin/products`,
      description: "Create a new product",
      requiresAuth: true,
    },
    update: {
      method: "PATCH",
      path: `/admin/products/:id`,
      description: "Update product details",
      requiresAuth: true,
    },
    delete: {
      method: "DELETE",
      path: `/admin/products/:id`,
      description: "Delete a product",
      requiresAuth: true,
    },
    variantCreate: {
      method: "POST",
      path: `/admin/products/:productId/variants`,
      description: "Create product variant",
      requiresAuth: true,
    },
    updateVariant: {
      method: "PATCH",
      path: `/admin/variants/:id`,
      description: "Update product variant",
      requiresAuth: true,
    },
    deleteVariant: {
      method: "DELETE",
      path: `/admin/variants/:id`,
      description: "Delete product variant",
      requiresAuth: true,
    },
    generateDescription: {
      method: "POST",
      path: `/admin/products/generate-description`,
      description: "Generate product description using AI",
      requiresAuth: true,
    },
    bulkImport: {
      method: "POST",
      path: `/admin/products/bulk-import`,
      description: "Bulk import products",
      requiresAuth: true,
    },
    aiSearch: {
      method: "POST",
      path: `/products/search`,
      description: "Semantic AI product search via Milvus",
      requiresAuth: false,
    },
  },

  orders: {
    summary: {
      method: "GET",
      path: `/admin/orders/summary`,
      description: "Get order summary cards",
      requiresAuth: true,
    },
    list: {
      method: "GET",
      path: `/orders`,
      description: "Get orders list with pagination",
      requiresAuth: true,
    },
    create: {
      method: "POST",
      path: `/orders`,
      description: "Create a new order",
      requiresAuth: true,
    },
    detail: {
      method: "GET",
      path: `/orders/:id`,
      description: "Get single order details",
      requiresAuth: true,
    },
    cancel: {
      method: "PATCH",
      path: `/orders/:id/cancel`,
      description: "Cancel an order",
      requiresAuth: true,
    },
    last: {
      method: "GET",
      path: `/orders/last`,
      description: "Get last placed order",
      requiresAuth: true,
    },
    updateStatus: {
      method: "PATCH",
      path: `/admin/orders/:id/status`,
      description: "Update order status (admin)",
      requiresAuth: true,
    },
  },

  discounts: {
    summary: {
      method: "GET",
      path: `/admin/discounts/summary`,
      description: "Get discount summary cards",
      requiresAuth: true,
    },
    list: {
      method: "GET",
      path: `/admin/discounts`,
      description: "Get discounts list",
      requiresAuth: true,
    },
    create: {
      method: "POST",
      path: `/admin/discounts`,
      description: "Create a discount",
      requiresAuth: true,
    },
    update: {
      method: "PATCH",
      path: `/admin/discounts/:id`,
      description: "Update discount",
      requiresAuth: true,
    },
    delete: {
      method: "DELETE",
      path: `/admin/discounts/:id`,
      description: "Delete discount",
      requiresAuth: true,
    },
    validate: {
      method: "POST",
      path: `/discounts/validate`,
      description: "Validate discount code",
      requiresAuth: true,
    },
    automatic: {
      method: "GET",
      path: `/discounts/automatic`,
      description: "Get automatic discount",
      requiresAuth: false,
    },
  },

  categories: {
    summary: {
      method: "GET",
      path: `/admin/categories/summary`,
      description: "Get category summary cards",
      requiresAuth: true,
    },
    list: {
      method: "GET",
      path: `/admin/categories`,
      description: "Get categories list",
      requiresAuth: true,
    },
    create: {
      method: "POST",
      path: `/admin/categories`,
      description: "Create a category",
      requiresAuth: true,
    },
    update: {
      method: "PATCH",
      path: `/admin/categories/:id`,
      description: "Update category",
      requiresAuth: true,
    },
    delete: {
      method: "DELETE",
      path: `/admin/categories/:id`,
      description: "Delete category",
      requiresAuth: true,
    },
  },

  users: {
    summary: {
      method: "GET",
      path: `/admin/users/summary`,
      description: "Get user summary cards",
      requiresAuth: true,
    },
    list: {
      method: "GET",
      path: `/admin/users`,
      description: "Get users list",
      requiresAuth: true,
    },
    block: {
      method: "PATCH",
      path: `/admin/users/:id`,
      description: "Block/unblock user",
      requiresAuth: true,
    },
  },

  reviews: {
    summary: {
      method: "GET",
      path: `/admin/reviews/summary`,
      description: "Get review summary cards",
      requiresAuth: true,
    },
    list: {
      method: "GET",
      path: `/reviews`,
      description: "Get reviews list",
      requiresAuth: true,
    },
    create: {
      method: "POST",
      path: `/reviews`,
      description: "Create a review",
      requiresAuth: true,
    },
    delete: {
      method: "DELETE",
      path: `/reviews/:id`,
      description: "Delete a review",
      requiresAuth: true,
    },
  },

  stats: {
    get: {
      method: "GET",
      path: `/admin/stats`,
      description: "Get admin stats",
      requiresAuth: true,
    },
  },

  images: {
    upload: {
      method: "POST",
      path: `/admin/images`,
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
