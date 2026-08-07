/**
 * The only place in the app that talks to the admin API.
 * Every call here needs a token carrying the admin role — the interceptor
 * attaches the token, the backend decides whether it is allowed.
 */
import apiClient from "./axios";
import { PAGE_LIMIT } from "../config";
import ENDPOINTS, { buildUrl } from "./endpoints";

export const fetchStockOverview = ({
  pagination = { cursor: 0, limit: PAGE_LIMIT },
  search = "",
  category,
  categoryId,
  stockLevel,
} = {}) => {
  const cat = category || categoryId;
  return apiClient.query(ENDPOINTS.products.list.path, {
    pagination: {
      cursor: pagination.cursor ?? 0,
      limit: pagination.limit ?? PAGE_LIMIT,
    },
    search,
    ...(cat ? { category: cat } : {}),
    ...(stockLevel ? { stockLevel } : {}),
  });
};

export const createProduct = (product) =>
  apiClient
    .post(ENDPOINTS.products.create.path, product, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    })
    .then((data) => data.product);

export const updateProduct = (id, changes) => {
  const url = buildUrl("products", "update", { id });
  return apiClient.patch(url, changes).then((data) => data.product);
};

export const deleteProduct = (id) => {
  const url = buildUrl("products", "delete", { id });
  return apiClient.delete(url);
};

export const createVariant = (productId, variant) => {
  const url = buildUrl("products", "variantCreate", { productId });
  return apiClient.post(url, variant).then((data) => data.variant);
};

export const fetchOrders = ({
  pagination = { cursor: 0, limit: PAGE_LIMIT },
  status,
  search = "",
} = {}) => {
  return apiClient.query(ENDPOINTS.orders.list.path, {
    pagination: {
      cursor: pagination.cursor ?? 0,
      limit: pagination.limit ?? PAGE_LIMIT,
    },
    search,
    ...(status ? { status } : {}),
  });
};

export const fetchStats = (range) =>
  apiClient.get(ENDPOINTS.stats.get.path, { params: { range } });

export const updateOrderStatus = (id, status) => {
  const url = buildUrl("orders", "updateStatus", { id });
  return apiClient.patch(url, { status }).then((data) => data.order);
};

export const updateProductVariant = (id, changes) => {
  const url = buildUrl("products", "updateVariant", { id });
  return apiClient.patch(url, changes).then((data) => data.variant);
};

export const deleteProductVariant = (id) => {
  const url = buildUrl("products", "deleteVariant", { id });
  return apiClient.delete(url);
};

export const fetchDiscounts = ({
  pagination = { cursor: 0, limit: PAGE_LIMIT },
  search = "",
  type,
} = {}) => {
  return apiClient.query(ENDPOINTS.discounts.list.path, {
    pagination: {
      cursor: pagination.cursor ?? 0,
      limit: pagination.limit ?? PAGE_LIMIT,
    },
    search,
    ...(type ? { type } : {}),
  });
};

export const createDiscount = (discount) =>
  apiClient
    .post(ENDPOINTS.discounts.create.path, discount)
    .then((data) => data.discount);

export const updateDiscount = (id, changes) => {
  const url = buildUrl("discounts", "update", { id });
  return apiClient.patch(url, changes).then((data) => data.discount);
};

export const deleteDiscount = (id) => {
  const url = buildUrl("discounts", "delete", { id });
  return apiClient.delete(url);
};

export const fetchCategories = ({
  pagination = { cursor: 0, limit: PAGE_LIMIT },
  search = "",
} = {}) => {
  return apiClient.query(ENDPOINTS.categories.list.path, {
    pagination: {
      cursor: pagination.cursor ?? 0,
      limit: pagination.limit ?? PAGE_LIMIT,
    },
    search,
  });
};

export const createCategory = (category) =>
  apiClient
    .post(ENDPOINTS.categories.create.path, category)
    .then((data) => data.category);

export const updateCategory = (id, changes) => {
  const url = buildUrl("categories", "update", { id });
  return apiClient.patch(url, changes).then((data) => data.category);
};

export const deleteCategory = (id) => {
  const url = buildUrl("categories", "delete", { id });
  return apiClient.delete(url);
};

export const fetchUsers = ({
  pagination = { cursor: 0, limit: PAGE_LIMIT },
  search = "",
  role,
} = {}) => {
  return apiClient.query(ENDPOINTS.users.list.path, {
    pagination: {
      cursor: pagination.cursor ?? 0,
      limit: pagination.limit ?? PAGE_LIMIT,
    },
    search,
    ...(role ? { role } : {}),
  });
};

export const setUserBlocked = (id, isBlocked) => {
  const url = buildUrl("users", "block", { id });
  return apiClient.patch(url, { isBlocked }).then((data) => data.user);
};

export const uploadVariantImage = ({ variantId, file }) => {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("variantId", variantId);
  return apiClient
    .post(ENDPOINTS.images.upload.path, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((data) => data.image);
};

export const generateDescription = (data) =>
  apiClient
    .post(ENDPOINTS.products.generateDescription.path, data)
    .then((res) => res.description);

export const importProducts = (formData) =>
  apiClient
    .post(ENDPOINTS.products.bulkImport.path, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    })
    .then((data) => data);
