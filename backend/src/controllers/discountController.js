/**
 * Discount controllers managing CRUD operations for coupon and automatic
 * discounts, as well as checking code applicability for carts.
 */

import {
  getDiscounts as fetchDiscounts,
  createDiscount as insertDiscount,
  updateDiscount as modifyDiscount,
  deleteDiscount as removeDiscount,
  validateDiscount as checkDiscount,
  getAutomaticDiscount as fetchAutomaticDiscount,
} from "../services/discountService.js";
import { handleError } from "../services/errorService.js";
import { buildPage } from "../utils/paginate.js";

export const getDiscounts = async (req, res) => {
  try {
    const { cursor, limit } = req.body.pagination;
    const { search = "", type } = req.body;
    const result = await fetchDiscounts(
      cursor,
      type === "all" ? undefined : type,
      limit,
      search,
    );
    const page = buildPage(result.rows, limit);
    res.json(page);
  } catch (error) {
    return handleError(res, error, "Fetch discounts");
  }
};

export const createDiscount = async (req, res) => {
  try {
    const discount = await insertDiscount(req.body);
    res.status(201).json({
      message: "Discount created",
      discount,
    });
  } catch (error) {
    return handleError(res, error, "Create discount");
  }
};

export const updateDiscount = async (req, res) => {
  try {
    const discount = await modifyDiscount(req.params.id, req.body);
    res.json({
      message: "Discount updated",
      discount,
    });
  } catch (error) {
    return handleError(res, error, "Update discount");
  }
};

export const deleteDiscount = async (req, res) => {
  try {
    await removeDiscount(req.params.id);
    res.json({ message: "Discount deleted" });
  } catch (error) {
    return handleError(res, error, "Delete discount");
  }
};

export const validateDiscount = async (req, res) => {
  const { couponCode, items, cartTotal } = req.body;
  try {
    const data = await checkDiscount(couponCode, items, cartTotal);
    if (!data) {
      return res.json({ discount: null });
    }
    res.json(data);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        message: error.message,
        discount: null,
      });
    }
    return handleError(res, error, "Validate discount");
  }
};

export const getAutomaticDiscount = async (req, res) => {
  const cartTotal =
    req.query.cartTotal !== undefined && req.query.cartTotal !== ""
      ? Number(req.query.cartTotal)
      : null;
  try {
    const data = await fetchAutomaticDiscount(cartTotal);
    if (!data) {
      return res.json({ discount: null });
    }
    res.json(data);
  } catch (error) {
    return handleError(res, error, "Get automatic discount");
  }
};
