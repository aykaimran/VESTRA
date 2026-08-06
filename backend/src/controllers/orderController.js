/**
 * Order controllers managing customer order placement, order history
 * retrieval, and canceling pending/unshipped orders.
 */

import {
  getLastOrder as fetchLastOrder,
  createOrder as insertOrder,
  getOrders as fetchOrders,
  getOrderById as fetchOrderById,
  cancelOrder as removeOrder,
} from "../services/orderService.js";
import { handleError } from "../services/errorService.js";
import { buildPage } from "../utils/paginate.js";
import config from "../config/config.js";

const MAX_LIMIT = config.pagination.maxLimit;

export const getLastOrder = async (req, res) => {
  try {
    const order = await fetchLastOrder(req.user.id);
    res.json({ order });
  } catch (error) {
    return handleError(res, error, "Fetch last order");
  }
};

export const createOrder = async (req, res) => {
  try {
    const order = await insertOrder(req.user.id, req.body);
    res.status(201).json({
      message: "Order confirmed",
      order,
    });
  } catch (error) {
    return handleError(res, error, "Create order");
  }
};

export const getOrders = async (req, res) => {
  try {
    const role = req.user.role;
    if (role === "admin") {
      const pagination = req.body?.pagination || {};
      const cursor = Number(pagination.cursor ?? req.body?.cursor ?? 0);
      const limit = Math.min(
        Math.max(Number(pagination.limit ?? req.body?.limit ?? MAX_LIMIT), 1),
        MAX_LIMIT,
      );
      const status = req.body?.status ?? undefined;
      const search = req.body?.search ?? "";
      const { rows, total } = await fetchOrders(role, req.user.id, {
        cursor,
        limit,
        status,
        search,
      });
      return res.json(buildPage(rows, limit, total));
    }
    const orders = await fetchOrders(role, req.user.id);
    res.json({ orders });
  } catch (error) {
    return handleError(res, error, "Fetch orders");
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await fetchOrderById(req.params.id, req.user.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.json({ order });
  } catch (error) {
    return handleError(res, error, "Fetch order");
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const order = await removeOrder(req.params.id, req.user.id);
    res.json({
      message: "Order cancelled",
      order,
    });
  } catch (error) {
    return handleError(res, error, "Cancel order");
  }
};
