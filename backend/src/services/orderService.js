/**
 * Order service containing database query operations for managing orders,
 * including order history retrieval, placement, and cancellation logic.
 */

import { QueryTypes } from "sequelize";
import {
  User,
  Orders,
  OrderItems,
  Products,
  ProductVariants,
  Discounts,
  Reviews,
} from "../models/index.js";
import sequelize from "../config/db.js";
import { toAbsoluteImageUrl } from "../utils/imageUrl.js";
import { throwError } from "./errorService.js";
import {
  calculateSaving,
  isDiscountEligible,
  validateDiscount,
} from "./discountService.js";
import {
  CANCELLABLE_STATUSES,
  MAX_PAGINATION_LIMIT,
  USER_ROLES,
  ACTIVE_STATUSES,
  CLOSED_STATUSES,
  ORDER_FILTER_TYPES,
} from "../constants/index.js";

const CANCELLABLE = new Set(CANCELLABLE_STATUSES);
const MAX_LIMIT = MAX_PAGINATION_LIMIT;
const HISTORY_INCLUDE = [
  {
    model: OrderItems,
    attributes: ["id", "productId", "quantity", "price"],
    include: [
      { model: Products, attributes: ["id", "name", "code"] },
      {
        model: ProductVariants,
        attributes: ["id", "size", "colour", "images"],
      },
    ],
  },
  {
    model: Discounts,
    attributes: ["id", "name", "code", "type", "valueType", "value"],
  },
];

const primaryImage = (variant) => {
  if (!variant) return null;
  const imgs = variant.images ?? [];
  const first = (Array.isArray(imgs) ? imgs : [])[0];
  return toAbsoluteImageUrl(first?.imageUrl);
};

const toHistoryOrder = (row, reviewedSet = new Set()) => {
  const order = row.toJSON();

  return {
    id: order.id,
    orderNo: order.orderNo,
    total: Number(order.totalAmount),
    status: order.status,
    placedAt: order.createdAt,
    canCancel: CANCELLABLE.has(order.status),
    name: order.name ?? "",
    phone: order.phone ?? "",
    address: order.address,
    city: order.city,
    state: order.state,
    postalCode: order.postalCode,
    discountAmount: Number(order.discountAmount || 0),
    discountCode: order.Discount ? order.Discount.code : null,
    items: (order.OrderItems ?? []).map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.Product?.name ?? "",
      size: item.ProductVariant?.size ?? null,
      colour: item.ProductVariant?.colour ?? null,
      image: primaryImage(item.ProductVariant),
      quantity: item.quantity,
      price: Number(item.price),
      isReviewed: reviewedSet.has(`${order.id}_${item.productId}`),
    })),
  };
};

const getLastOrder = async (userId) => {
  const order = await Orders.findOne({
    where: { userId },
    order: [["id", "DESC"]],
    attributes: [
      "orderNo",
      "address",
      "city",
      "state",
      "postalCode",
      "name",
      "phone",
    ],
  });

  if (!order) return null;

  return {
    orderNo: order.orderNo,
    name: order.name ?? "",
    phone: order.phone ?? "",
    address: order.address,
    city: order.city,
    state: order.state,
    postalCode: order.postalCode,
  };
};

const createOrder = async (
  userId,
  { name, phone, address, city, state, postalCode, items, couponCode },
) => {
  const user = await User.findByPk(userId);

  const variants = await ProductVariants.findAll({
    where: { id: items.map((item) => item.variantId) },
  });
  const products = await Products.findAll({
    where: { id: variants.map((variant) => variant.productId) },
    attributes: ["id", "name", "price"],
  });

  const variantById = new Map(variants.map((variant) => [variant.id, variant]));
  const productById = new Map(products.map((product) => [product.id, product]));

  const lines = items.map((item) => {
    const variant = variantById.get(item.variantId);
    const product = variant && productById.get(variant.productId);

    if (!product)
      throwError(409, "An item in your cart is no longer available");
    if (variant.stockQuantity < item.quantity) {
      throwError(
        409,
        variant.stockQuantity === 0
          ? `${product.name} is out of stock`
          : `Only ${variant.stockQuantity} left of ${product.name}`,
      );
    }
    return {
      variant,
      product,
      quantity: item.quantity,
      price: Number(product.price),
    };
  });

  const subtotal = lines.reduce(
    (sum, line) => sum + line.price * line.quantity,
    0,
  );

  let finalDiscountId = null;
  let finalDiscountAmount = 0;

  try {
    const discountValidation = await validateDiscount(couponCode, subtotal);
    if (discountValidation && discountValidation.discount) {
      finalDiscountId = discountValidation.discount.id;
      finalDiscountAmount = discountValidation.discount.discountAmount;
      const discount = await Discounts.findByPk(finalDiscountId);
      if (discount) {
        await discount.increment("usageCount", { by: 1 });
      }
    }
  } catch (err) {
    if (couponCode) {
      throwError(409, err.message || "Coupon is invalid or expired");
    }
  }

  const totalAmount = Math.round((subtotal - finalDiscountAmount) * 100) / 100;

  const order = await Orders.create({
    userId: user.id,
    discountId: finalDiscountId,
    discountAmount: finalDiscountAmount,
    orderNo: "PENDING",
    totalAmount,
    status: "confirmed",
    address,
    city,
    state,
    postalCode,
    name,
    phone,
    details: null,
  });

  const orderNumber = `VES-${order.id + 100}`;
  await order.update({ orderNo: orderNumber });

  await OrderItems.bulkCreate(
    lines.map((line) => ({
      orderId: order.id,
      productId: line.product.id,
      productVariantId: line.variant.id,
      quantity: line.quantity,
      price: line.price,
    })),
  );

  for (const line of lines) {
    await line.variant.decrement("stockQuantity", { by: line.quantity });
  }

  await user.update({
    name,
    phone: phone || null,
    address,
    city,
    state,
    postalCode,
    lastOrderDate: new Date(),
  });

  return {
    id: order.id,
    orderNo: order.orderNo,
    total: Number(order.totalAmount),
    status: order.status,
  };
};

const getOrders = async (
  role,
  userId,
  status,
  cursor,
  limit = MAX_LIMIT,
  search = "",
) => {
  const conditions = ["o.id > :cursor"];
  const replacements = {
    cursor: cursor,
    limit: limit + 1,
    userId: userId,
  };

  if (role !== USER_ROLES.ADMIN) {
    conditions.push("o.userId = :userId");
  }

  if (status && status !== ORDER_FILTER_TYPES.ALL) {
    if (status === ORDER_FILTER_TYPES.ACTIVE) {
      const activeList = ACTIVE_STATUSES.map((s) => `'${s}'`).join(",");
      conditions.push(`o.status IN (${activeList})`);
    } else if (status === ORDER_FILTER_TYPES.CLOSED) {
      const closedList = CLOSED_STATUSES.map((s) => `'${s}'`).join(",");
      conditions.push(`o.status IN (${closedList})`);
    } else {
      conditions.push("o.status = :status");
      replacements.status = status;
    }
  }

  if (search) {
    conditions.push(
      "(o.orderNo LIKE :search OR u.name LIKE :search OR u.email LIKE :search)",
    );
    replacements.search = `%${search}%`;
  }

  const whereClause = conditions.join(" AND ");

  const rows = await sequelize.query(
    `SELECT o.id, o.orderNo, o.totalAmount, o.status, o.createdAt,
            o.address, o.city, o.state, o.postalCode, o.phone,
            o.discountAmount,
            u.name AS customerName, u.email AS customerEmail
     FROM Orders o
     LEFT JOIN Users u ON u.id = o.userId
     WHERE ${whereClause}
     ORDER BY o.id ASC
     LIMIT :limit`,
    { replacements, type: QueryTypes.SELECT },
  );

  if (rows.length === 0) {
    return [];
  }
  const orderIds = rows.map((r) => r.id);
  const itemRows = await sequelize.query(
    `SELECT oi.orderId, oi.id, oi.productId, oi.quantity, oi.price,
            p.name AS productName, p.code AS productCode,
            pv.size, pv.colour, pv.images AS imagesJson
     FROM OrderItems oi
     LEFT JOIN Products p ON p.id = oi.productId
     LEFT JOIN ProductVariants pv ON pv.id = oi.productVariantId
     WHERE oi.orderId IN (:ids)`,
    { replacements: { ids: orderIds }, type: QueryTypes.SELECT },
  );

  const itemsMap = new Map();
  for (const item of itemRows) {
    if (!itemsMap.has(item.orderId)) itemsMap.set(item.orderId, []);
    let imgs = [];
    try {
      imgs =
        typeof item.imagesJson === "string"
          ? JSON.parse(item.imagesJson)
          : (item.imagesJson ?? []);
      imgs = Array.isArray(imgs) ? imgs : [];
    } catch {
      imgs = [];
    }
    itemsMap.get(item.orderId).push({
      id: item.id,
      productId: item.productId,
      productCode: item.productCode ?? null,
      name: item.productName ?? "(product removed)",
      size: item.size ?? null,
      colour: item.colour ?? null,
      quantity: item.quantity,
      price: Number(item.price),
      image: imgs[0] ? toAbsoluteImageUrl(imgs[0].imageUrl) : null,
    });
  }
  const adminReviewRows = await sequelize.query(
    `SELECT DISTINCT orderId FROM Reviews WHERE orderId IN (:ids)`,
    { replacements: { ids: orderIds }, type: QueryTypes.SELECT },
  );
  const adminReviewedOrderIds = new Set(adminReviewRows.map((r) => r.orderId));

  let reviewedSet = new Set();
  let discountMap = new Map();

  if (role !== USER_ROLES.ADMIN) {
    const userReviews = await Reviews.findAll({
      where: { userId },
      attributes: ["orderId", "productId"],
      raw: true,
    });
    reviewedSet = new Set(
      userReviews.map((r) => `${r.orderId}_${r.productId}`),
    );

    const ordersWithDiscounts = rows.filter((o) => o.discountAmount > 0);
    if (ordersWithDiscounts.length > 0) {
      const discountIds = ordersWithDiscounts.map((o) => o.id);
      const discounts = await sequelize.query(
        `SELECT od.id AS orderId, d.code 
         FROM Orders od
         JOIN Discounts d ON d.id = od.discountId
         WHERE od.id IN (:ids)`,
        { replacements: { ids: discountIds }, type: QueryTypes.SELECT },
      );
      discountMap = new Map(discounts.map((d) => [d.orderId, d.code]));
    }
  }
  const shaped = rows.map((o) => {
    const items = itemsMap.get(o.id) ?? [];
    const baseOrder = {
      id: o.id,
      orderNo: o.orderNo,
      total: Number(o.totalAmount),
      status: o.status,
      placedAt: o.createdAt,
      address: [o.address, o.city, o.state, o.postalCode]
        .filter(Boolean)
        .join(", "),
      phone: o.phone || "",
      city: o.city,
      discountAmount: Number(o.discountAmount || 0),
    };

    //for admin=>include customer info, summary stats and review status
    if (role === USER_ROLES.ADMIN) {
      return {
        ...baseOrder,
        customerName: o.customerName || "—",
        customerEmail: o.customerEmail ?? "(account deleted)",
        lineCount: items.length,
        unitCount: items.reduce((s, i) => s + i.quantity, 0),
        hasReview: adminReviewedOrderIds.has(o.id),
        items, // Admin gets full item details
      };
    }

    //for customer=> include review status and discount code
    return {
      ...baseOrder,
      canCancel: CANCELLABLE.has(o.status),
      discountCode: discountMap.get(o.id) || null,
      items: items.map((item) => ({
        ...item,
        isReviewed: reviewedSet.has(`${o.id}_${item.productId}`),
      })),
    };
  });

  return shaped;
};

const getOrderById = async (orderId, userId) => {
  const order = await Orders.findOne({
    where: { id: orderId, userId },
    include: HISTORY_INCLUDE,
  });

  if (!order) return null;

  const userReviews = await Reviews.findAll({
    where: { userId },
    attributes: ["productId", "orderId"],
  });
  const reviewedSet = new Set(
    userReviews.map((r) => `${r.orderId}_${r.productId}`),
  );

  return toHistoryOrder(order, reviewedSet);
};

const cancelOrder = async (orderId, userId) => {
  const order = await Orders.findOne({
    where: { id: orderId, userId },
    include: [
      { model: OrderItems, attributes: ["productVariantId", "quantity"] },
    ],
  });

  if (!order) throwError(404, "Order not found");
  if (order.status === "cancelled")
    throwError(409, "This order is already cancelled");
  if (!CANCELLABLE.has(order.status)) {
    throwError(409, `A ${order.status} order cannot be cancelled`);
  }

  await order.update({ status: "cancelled" });

  if (order.discountId) {
    const discount = await Discounts.findByPk(order.discountId);
    if (discount) {
      await discount.decrement("usageCount", { by: 1 });
    }
  }

  for (const item of order.OrderItems) {
    if (!item.productVariantId) continue;
    await ProductVariants.increment("stockQuantity", {
      by: item.quantity,
      where: { id: item.productVariantId },
    });
  }

  return {
    id: order.id,
    orderNo: order.orderNo,
    status: order.status,
  };
};

const getOrderSummary = async () => {
  const [[row]] = await Promise.all([
    sequelize.query(
      `SELECT
         COUNT(*) AS totalOrders,
         SUM(CASE WHEN status IN (:activeStatuses) THEN 1 ELSE 0 END) AS inProgress,
         COALESCE(SUM(totalAmount), 0) AS grossRevenue
       FROM Orders
       WHERE status NOT IN (:voidedStatuses)`,
      {
        replacements: {
          activeStatuses: ACTIVE_STATUSES,
          voidedStatuses: CLOSED_STATUSES,
        },
        type: QueryTypes.SELECT,
      },
    ),
  ]);

  return {
    totalOrders: Number(row.totalOrders),
    inProgress: Number(row.inProgress),
    grossRevenue: Number(row.grossRevenue),
  };
};

const getOrderStatusCounts = async (role, userId) => {
  const where = {};
  if (role !== USER_ROLES.ADMIN) {
    where.userId = userId;
  }
  const rows = await Orders.findAll({
    where,
    attributes: ["status"],
  });

  let all = 0;
  let active = 0;
  let delivered = 0;
  let cancelled = 0;

  rows.forEach((row) => {
    all++;
    const s = row.status;
    if (s === "pending" || s === "confirmed" || s === "processing" || s === "shipped") {
      active++;
    } else if (s === "delivered") {
      delivered++;
    } else if (s === "cancelled" || s === "refunded") {
      cancelled++;
    }
  });

  return { all, active, delivered, cancelled };
};

export {
  getLastOrder,
  createOrder,
  getOrders,
  getOrderById,
  cancelOrder,
  getOrderSummary,
  getOrderStatusCounts,
};
