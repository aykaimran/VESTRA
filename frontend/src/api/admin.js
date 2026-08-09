/**
 * The only place in the app that talks to the admin API.
 * Every call here needs a token carrying the admin role — the interceptor
 * attaches the token, the backend decides whether it is allowed.
 */
import apiClient from "./axios";
import { PAGE_LIMIT } from "../config";
import ENDPOINTS, { buildUrl } from "./endpoints";

const buildPaginationPayload = (pagination = {}) => {
  const p = { limit: pagination.limit ?? PAGE_LIMIT };
  if (pagination.cursor !== undefined && pagination.cursor !== null) {
    p.cursor = pagination.cursor;
  }
  return p;
};

export const fetchStockOverview = async ({
  pagination = {},
  search = "",
  category,
  categoryId,
  stockLevel,
} = {}) => {
  const cat = category || categoryId;
  const response = await apiClient.query(ENDPOINTS.products.list.path, {
    pagination: buildPaginationPayload(pagination),
    search,
    ...(cat ? { category: cat } : {}),
    ...(stockLevel ? { stockLevel } : {}),
  });
  return response;
};

export const createProduct = async (product) => {
  const response = await apiClient.post(
    ENDPOINTS.products.create.path,
    product,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );
  return response.product;
};

export const updateProduct = async (id, changes) => {
  const url = buildUrl("products", "update", { id });
  const response = await apiClient.patch(url, changes);
  return response.product;
};

export const deleteProduct = async (id) => {
  const url = buildUrl("products", "delete", { id });
  const response = await apiClient.delete(url);
  return response;
};

export const createVariant = async (productId, variant) => {
  const url = buildUrl("products", "variantCreate", { productId });
  const response = await apiClient.post(url, variant);
  return response.variant;
};

export const fetchOrders = async ({
  pagination = {},
  status,
  search = "",
} = {}) => {
  const response = await apiClient.query(ENDPOINTS.orders.list.path, {
    pagination: buildPaginationPayload(pagination),
    search,
    ...(status ? { status } : {}),
  });
  return response;
};

export const fetchStats = async (range) => {
  const response = await apiClient.get(ENDPOINTS.stats.get.path, {
    params: { range },
  });
  return response;
};

// Dashboard API calls
export const fetchDashboardKpis = async (timeFilter) => {
  const response = await apiClient.get(ENDPOINTS.dashboard.kpis.path, {
    params: { timeFilter },
  });
  return response;
};

export const fetchDashboardWeeklyStats = async () => {
  const response = await apiClient.get(ENDPOINTS.dashboard.weeklystats.path);
  return response;
};

export const fetchDashboardRecent = async () => {
  const response = await apiClient.get(ENDPOINTS.dashboard.recent.path);
  return response;
};

// Summary Card API calls
export const fetchProductSummary = async () => {
  const response = await apiClient.get(ENDPOINTS.products.summary.path);
  return response;
};

export const fetchCategorySummary = async () => {
  const response = await apiClient.get(ENDPOINTS.categories.summary.path);
  return response;
};

export const fetchReviewSummary = async () => {
  const response = await apiClient.get(ENDPOINTS.reviews.summary.path);
  return response;
};

export const fetchOrderSummary = async () => {
  const response = await apiClient.get(ENDPOINTS.orders.summary.path);
  return response;
};

export const fetchDiscountSummary = async () => {
  const response = await apiClient.get(ENDPOINTS.discounts.summary.path);
  return response;
};

export const fetchUserSummary = async () => {
  const response = await apiClient.get(ENDPOINTS.users.summary.path);
  return response;
};

export const updateOrderStatus = async (id, status) => {
  const url = buildUrl("orders", "updateStatus", { id });
  const response = await apiClient.patch(url, { status });
  return response.order;
};

export const updateProductVariant = async (id, changes) => {
  const url = buildUrl("products", "updateVariant", { id });
  const response = await apiClient.patch(url, changes);
  return response.variant;
};

export const deleteProductVariant = async (id) => {
  const url = buildUrl("products", "deleteVariant", { id });
  const response = await apiClient.delete(url);
  return response;
};

export const fetchDiscounts = async ({
  pagination = {},
  search = "",
  type,
} = {}) => {
  const response = await apiClient.query(ENDPOINTS.discounts.list.path, {
    pagination: buildPaginationPayload(pagination),
    search,
    ...(type ? { type } : {}),
  });
  return response;
};

export const createDiscount = async (discount) => {
  const response = await apiClient.post(
    ENDPOINTS.discounts.create.path,
    discount,
  );
  return response.discount;
};

export const updateDiscount = async (id, changes) => {
  const url = buildUrl("discounts", "update", { id });
  const response = await apiClient.patch(url, changes);
  return response.discount;
};

export const deleteDiscount = async (id) => {
  const url = buildUrl("discounts", "delete", { id });
  const response = await apiClient.delete(url);
  return response;
};

export const fetchCategories = async ({
  pagination = {},
  search = "",
} = {}) => {
  const response = await apiClient.query(ENDPOINTS.categories.list.path, {
    pagination: buildPaginationPayload(pagination),
    search,
  });
  return response;
};

export const createCategory = async (category) => {
  const response = await apiClient.post(
    ENDPOINTS.categories.create.path,
    category,
  );
  return response.category;
};

export const updateCategory = async (id, changes) => {
  const url = buildUrl("categories", "update", { id });
  const response = await apiClient.patch(url, changes);
  return response.category;
};

export const deleteCategory = async (id) => {
  const url = buildUrl("categories", "delete", { id });
  const response = await apiClient.delete(url);
  return response;
};

export const fetchUsers = async ({
  pagination = {},
  search = "",
  role,
} = {}) => {
  const response = await apiClient.query(ENDPOINTS.users.list.path, {
    pagination: buildPaginationPayload(pagination),
    search,
    ...(role ? { role } : {}),
  });
  return response;
};

export const setUserBlocked = async (id, isBlocked) => {
  const url = buildUrl("users", "block", { id });
  const response = await apiClient.patch(url, { isBlocked });
  return response.user;
};

export const uploadVariantImage = async ({ variantId, file }) => {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("variantId", variantId);
  const response = await apiClient.post(
    ENDPOINTS.images.upload.path,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    },
  );
  return response.image;
};

export const generateDescription = async (data) => {
  const response = await apiClient.post(
    ENDPOINTS.products.generateDescription.path,
    data,
  );
  return response.description;
};

export const importProducts = async (formData) => {
  const response = await apiClient.post(
    ENDPOINTS.products.bulkImport.path,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );
  return response;
};
