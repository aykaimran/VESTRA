/**
 * The only place in the app that talks to the admin API.
 * Every call here needs a token carrying the admin role — the interceptor
 * attaches the token, the backend decides whether it is allowed.
 */
import api from "./axios";

export const fetchStockOverview = () =>
  api.get("/api/products").then((data) => data.products ?? []);

export const createProduct = (product) =>
  api
    .post("/api/admin/products", product, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    })
    .then((data) => data.product);

export const updateProduct = (id, changes) =>
  api.put(`/api/admin/products/${id}`, changes).then((data) => data.product);

export const deleteProduct = (id) => api.delete(`/api/admin/products/${id}`);

export const createVariant = (productId, variant) =>
  api
    .post(`/api/admin/products/${productId}/variants`, variant)
    .then((data) => data.variant);

export const fetchOrders = () =>
  api.get("/api/orders").then((data) => data.orders ?? []);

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

export const fetchDiscounts = () =>
  api.get("/api/admin/discounts").then((data) => ({
    discounts: data.discounts ?? [],
    summary: data.summary ?? { redemptions: 0, impact: 0 },
  }));

export const createDiscount = (discount) =>
  api.post("/api/admin/discounts", discount).then((data) => data.discount);

export const updateDiscount = (id, changes) =>
  api
    .patch(`/api/admin/discounts/${id}`, changes)
    .then((data) => data.discount);

export const deleteDiscount = (id) => api.delete(`/api/admin/discounts/${id}`);

export const fetchCategories = () =>
  api.get("/api/admin/categories").then((data) => data.categories ?? []);

export const createCategory = (category) =>
  api.post("/api/admin/categories", category).then((data) => data.category);

export const updateCategory = (id, changes) =>
  api
    .patch(`/api/admin/categories/${id}`, changes)
    .then((data) => data.category);

export const deleteCategory = (id) => api.delete(`/api/admin/categories/${id}`);

export const fetchUsers = () =>
  api.get("/api/admin/users").then((data) => data.users ?? []);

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