/**
 * Order service containing database query operations for managing orders,
 * including order history retrieval, placement, and cancellation logic.
 */

import {
  User,
  Orders,
  OrderItems,
  Products,
  ProductVariants,
  Discounts,
  Reviews,
} from "../models/index.js";
import { toAbsoluteImageUrl } from "../utils/imageUrl.js";
import { throwError } from "./errorService.js";
import {
  calculateSaving,
  isDiscountEligible,
  validateDiscount,
} from "./discountService.js";

const CANCELLABLE = new Set(["pending", "confirmed", "processing", "shipped"]);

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

const getOrders = async (role, userId) => {
  const where = role === "admin" ? {} : { userId };

  const orders = await Orders.findAll({
    where,
    include: [
      ...HISTORY_INCLUDE,
      { model: User, attributes: ["name", "email"] },
    ],
    order: [["id", "DESC"]],
  });

  if (role === "admin") {
    return orders.map((order) => {
      const o = order.toJSON();
      const lineCount = o.OrderItems ? o.OrderItems.length : 0;
      const unitCount = o.OrderItems
        ? o.OrderItems.reduce((sum, item) => sum + item.quantity, 0)
        : 0;

      return {
        id: o.id,
        orderNo: o.orderNo,
        total: Number(o.totalAmount),
        status: o.status,
        placedAt: o.createdAt,
        customerName: o.User?.name || "—",
        customerEmail: o.User?.email ?? "(account deleted)",
        phone: o.phone || "",
        city: o.city,
        address: [o.address, o.city, o.state, o.postalCode]
          .filter(Boolean)
          .join(", "),
        lineCount,
        unitCount,
        items: (o.OrderItems ?? []).map((item) => ({
          id: item.id,
          productId: item.productId,
          productCode: item.Product?.code ?? null,
          name: item.Product?.name ?? "(product removed)",
          size: item.ProductVariant?.size ?? null,
          colour: item.ProductVariant?.colour ?? null,
          quantity: item.quantity,
          price: Number(item.price),
          image: primaryImage(item.ProductVariant),
        })),
      };
    });
  } else {
    const userReviews = await Reviews.findAll({
      where: { userId },
      attributes: ["productId", "orderId"],
    });
    const reviewedSet = new Set(
      userReviews.map((r) => `${r.orderId}_${r.productId}`),
      //to check whether the user has made a review of that product and order or not.
    );
    return orders.map((o) => toHistoryOrder(o, reviewedSet));
  }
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

export { getLastOrder, createOrder, getOrders, getOrderById, cancelOrder };
