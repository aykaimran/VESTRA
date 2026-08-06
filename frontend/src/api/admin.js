/**
 * The only place in the app that talks to the admin API.
 * Every call here needs a token carrying the admin role — the interceptor
 * attaches the token, the backend decides whether it is allowed.
 */
import api from "./axios";
import { PAGE_LIMIT } from "../config";

export const fetchStockOverview = ({ cursor = 0, limit = PAGE_LIMIT, search = "", category, categoryId, stockLevel, pagination } = {}) => {
  const c = pagination?.cursor ?? cursor;
  const l = pagination?.limit ?? limit;
  const cat = category || categoryId;
  return api({
    method: "QUERY",
    url: "/api/products",
    data: {
      pagination: { cursor: c, limit: l },
      search,
      ...(cat ? { category: cat } : {}),
      ...(stockLevel ? { stockLevel } : {}),
    },
  });
};

export const createProduct = (product) =>
  api
    .post("/api/admin/products", product, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    })
    .then((data) => data.product);

export const updateProduct = (id, changes) =>
  api.patch(`/api/admin/products/${id}`, changes).then((data) => data.product);

export const deleteProduct = (id) => api.delete(`/api/admin/products/${id}`);

export const createVariant = (productId, variant) =>
  api
    .post(`/api/admin/products/${productId}/variants`, variant)
    .then((data) => data.variant);

export const fetchOrders = ({ cursor = 0, limit = PAGE_LIMIT, status, search = "", pagination } = {}) => {
  const c = pagination?.cursor ?? cursor;
  const l = pagination?.limit ?? limit;
  return api({
    method: "QUERY",
    url: "/api/orders",
    data: {
      pagination: { cursor: c, limit: l },
      search,
      ...(status ? { status } : {}),
    },
  });
};

export const fetchStats = (range) =>
  api.get("/api/admin/stats", { params: { range } });

export const updateOrderStatus = (id, status) =>
  api
    .patch(`/api/admin/orders/${id}/status`, { status })
    .then((data) => data.order);

export const updateProductVariant = (id, changes) =>
  api.patch(`/api/admin/variants/${id}`, changes).then((data) => data.variant);

export const deleteProductVariant = (id) =>
  api.delete(`/api/admin/variants/${id}`);

export const fetchDiscounts = ({ cursor = 0, limit = PAGE_LIMIT, search = "", type, isActive, pagination } = {}) => {
  const c = pagination?.cursor ?? cursor;
  const l = pagination?.limit ?? limit;
  return api({
    method: "QUERY",
    url: "/api/admin/discounts",
    data: {
      pagination: { cursor: c, limit: l },
      search,
      ...(type ? { type } : {}),
      ...(isActive !== undefined ? { isActive } : {}),
    },
  });
};

export const createDiscount = (discount) =>
  api.post("/api/admin/discounts", discount).then((data) => data.discount);

export const updateDiscount = (id, changes) =>
  api
    .patch(`/api/admin/discounts/${id}`, changes)
    .then((data) => data.discount);

export const deleteDiscount = (id) => api.delete(`/api/admin/discounts/${id}`);

export const fetchCategories = ({ cursor = 0, limit = PAGE_LIMIT, search = "", pagination } = {}) => {
  const c = pagination?.cursor ?? cursor;
  const l = pagination?.limit ?? limit;
  return api({
    method: "QUERY",
    url: "/api/admin/categories",
    data: {
      pagination: { cursor: c, limit: l },
      search,
    },
  });
};

export const createCategory = (category) =>
  api.post("/api/admin/categories", category).then((data) => data.category);

export const updateCategory = (id, changes) =>
  api
    .patch(`/api/admin/categories/${id}`, changes)
    .then((data) => data.category);

export const deleteCategory = (id) => api.delete(`/api/admin/categories/${id}`);

export const fetchUsers = ({ cursor = 0, limit = PAGE_LIMIT, search = "", isBlocked, role, pagination } = {}) => {
  const c = pagination?.cursor ?? cursor;
  const l = pagination?.limit ?? limit;
  return api({
    method: "QUERY",
    url: "/api/admin/users",
    data: {
      pagination: { cursor: c, limit: l },
      search,
      ...(isBlocked !== undefined ? { isBlocked } : {}),
      ...(role ? { role } : {}),
    },
  });
};

export const setUserBlocked = (id, isBlocked) =>
  api.patch(`/api/admin/users/${id}`, { isBlocked }).then((data) => data.user);

export const uploadVariantImage = ({ variantId, file }) => {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("variantId", variantId);
  return api
    .post("/api/admin/images", formData, {
      headers: { "Content-Type": "multipart/form-data" }, //Divides the payload into multiple "parts" separated by boundary markers
    })
    .then((data) => data.image);
};

export const generateDescription = (data) =>
  api
    .post("/api/admin/products/generate-description", data)
    .then((res) => res.description);


export const importProducts = (formData) =>
  api
    .post("/api/admin/products/bulk-import", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    })
    .then((data) => data);