/**
 * Checkout and order-history controllers.
 * Prices and stock are re-read server-side; every history query is scoped to the
 * signed-in user's id.
 *
 * NOTE: There is no ProductImage table in the seed.js schema.
 * Images are read from ProductVariants.images JSON column.
 */

import {
  User,
  Orders,
  OrderItems,
  Products,
  ProductVariants,
  Discounts,
} from "../models/index.js";
import { toAbsoluteImageUrl } from "../utils/imageUrl.js";

const fail = (status, message) => Object.assign(new Error(message), { status });
const CANCELLABLE = new Set(["pending", "confirmed", "processing", "shipped"]);

const HISTORY_INCLUDE = [
  {
    model: OrderItems,
    attributes: ["id", "productId", "quantity", "price"],
    include: [
      { model: Products, attributes: ["id", "name"] },
      {
        model: ProductVariants,
        attributes: ["id", "size", "colour", "images"],
      },
    ],
  },
];

/**
 * Extract the first image URL from a variant's images JSON column.
 * Each element in the array is { imageUrl: string }.
 */
const primaryImage = (variant) => {
  if (!variant) return null;
  const imgs = variant.images ?? [];
  const first = (Array.isArray(imgs) ? imgs : [])[0];
  return toAbsoluteImageUrl(first?.imageUrl);
};

const toHistoryOrder = (row) => {
  const order = row.toJSON();

  return {
    id: order.id,
    orderNo: order.orderNo,
    total: Number(order.totalAmount),
    status: order.status,
    placedAt: order.createdAt,
    canCancel: CANCELLABLE.has(order.status),
    name: order.details?.name ?? "",
    phone: order.details?.phone ?? "",
    address: order.address,
    city: order.city,
    state: order.state,
    postalCode: order.postalCode,
    items: (order.OrderItems ?? []).map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.Product?.name ?? "",
      size: item.ProductVariant?.size ?? null,
      colour: item.ProductVariant?.colour ?? null,
      image: primaryImage(item.ProductVariant),
      quantity: item.quantity,
      price: Number(item.price),
    })),
  };
};

export const getLastOrder = async (req, res) => {
  try {
    const order = await Orders.findOne({
      where: { userId: req.user.id },
      order: [["id", "DESC"]],
      attributes: [
        "orderNo",
        "address",
        "city",
        "state",
        "postalCode",
        "details",
      ],
    });

    if (!order) return res.json({ order: null });

    res.json({
      order: {
        orderNo: order.orderNo,
        name: order.details?.name ?? "",
        phone: order.details?.phone ?? "",
        address: order.address,
        city: order.city,
        state: order.state,
        postalCode: order.postalCode,
      },
    });
  } catch (error) {
    console.error("Fetch last order error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createOrder = async (req, res) => {
  try {
    const {
      name,
      phone,
      address,
      city,
      state,
      postalCode,
      items,
      discountId,
      discountAmount,
    } = req.body;

    const user = await User.findByPk(req.user.id);
    if (!user) throw fail(401, "Account no longer exists");

    const variants = await ProductVariants.findAll({
      where: { id: items.map((item) => item.variantId) },
    });
    const products = await Products.findAll({
      where: { id: variants.map((variant) => variant.productId) },
      attributes: ["id", "name", "price"],
    });

    const variantById = new Map(
      variants.map((variant) => [variant.id, variant]),
    ); // hashmaps for fast lookup
    const productById = new Map(
      products.map((product) => [product.id, product]),
    );

    const lines = items.map((item) => {
      const variant = variantById.get(item.variantId);
      const product = variant && productById.get(variant.productId);

      if (!product)
        throw fail(409, "An item in your cart is no longer available");
      if (variant.stockQuantity < item.quantity) {
        throw fail(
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

    if (discountId) {
      const discount = await Discounts.findByPk(discountId);
      if (discount && discount.isActive) {
        const now = new Date();
        const startValid =
          !discount.startAt || new Date(discount.startAt) <= now;
        const endValid = !discount.endAt || new Date(discount.endAt) >= now;
        const limitValid =
          discount.usageLimit === null ||
          discount.usageCount < discount.usageLimit;
        const minOrderValid =
          discount.minOrderAmount === null ||
          subtotal >= Number(discount.minOrderAmount);

        if (startValid && endValid && limitValid && minOrderValid) {
          finalDiscountId = discount.id;
          if (discount.valueType === "percentage") {
            finalDiscountAmount =
              Math.round(((subtotal * Number(discount.value)) / 100) * 100) /
              100;
          } else {
            finalDiscountAmount = Math.min(Number(discount.value), subtotal);
          }
          await discount.increment("usageCount", { by: 1 });
        }
      }
    }

    const totalAmount =
      Math.round((subtotal - finalDiscountAmount) * 100) / 100;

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
      details: { name, phone: phone || null },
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
    });

    res.status(201).json({
      message: "Order confirmed",
      order: {
        id: order.id,
        orderNo: order.orderNo,
        total: Number(order.totalAmount),
        status: order.status,
      },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Create order error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getOrders = async (req, res) => {
  try {
    const orders = await Orders.findAll({
      where: { userId: req.user.id },
      include: HISTORY_INCLUDE,
      order: [["id", "DESC"]],
    });

    res.json({ orders: orders.map(toHistoryOrder) });
  } catch (error) {
    console.error("Fetch orders error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await Orders.findOne({
      where: { id: req.params.id, userId: req.user.id },
      include: HISTORY_INCLUDE,
    });

    if (!order) return res.status(404).json({ message: "Order not found" });

    res.json({ order: toHistoryOrder(order) });
  } catch (error) {
    console.error("Fetch order error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const order = await Orders.findOne({
      where: { id: req.params.id, userId: req.user.id },
      include: [
        { model: OrderItems, attributes: ["productVariantId", "quantity"] },
      ],
    });

    if (!order) throw fail(404, "Order not found");
    if (order.status === "cancelled")
      throw fail(409, "This order is already cancelled");
    if (!CANCELLABLE.has(order.status)) {
      throw fail(409, `A ${order.status} order cannot be cancelled`);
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

    res.json({
      message: "Order cancelled",
      order: { id: order.id, orderNo: order.orderNo, status: order.status },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Cancel order error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
