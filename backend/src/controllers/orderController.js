/**
 * Checkout and order-history controllers.
 * Prices and stock are re-read server-side; every history query is scoped to the
 * signed-in user's id.
 */

import {
  User,
  Orders,
  OrderItems,
  Products,
  ProductVariants,
  ProductImage,
  Discounts,
} from "../models/index.js";
import { toAbsoluteImageUrl } from "../utils/imageUrl.js";

const fail = (status, message) => Object.assign(new Error(message), { status });
const CANCELLABLE = new Set(["pending", "confirmed", "processing", "shipped"]);
const HISTORY_INCLUDE = [
  {
    model: OrderItems,
    attributes: ["Id", "ProductId", "Quantity", "Price"],
    include: [
      { model: Products, attributes: ["Id", "Name"] },
      {
        model: ProductVariants,
        attributes: ["Id", "size", "colour"],
        include: [
          { model: ProductImage, attributes: ["Image_url", "display_order"] },
        ],
      },
    ],
  },
];

const primaryImage = (variant) =>
  toAbsoluteImageUrl(
    [...(variant?.ProductImages ?? [])].sort(
      (a, b) => a.display_order - b.display_order,
    )[0]?.Image_url,
  );

const toHistoryOrder = (row) => {
  const order = row.toJSON();

  return {
    id: order.Id,
    orderNo: order.OrderNo,
    total: Number(order.TotalAmount),
    status: order.Status,
    placedAt: order.createdAt,
    canCancel: CANCELLABLE.has(order.Status),
    name: order.details?.name ?? "",
    phone: order.details?.phone ?? "",
    address: order.Address,
    city: order.City,
    state: order.State,
    postalCode: order["Postal Code"],
    items: (order.OrderItems ?? []).map((item) => ({
      id: item.Id,
      productId: item.ProductId,
      name: item.Product?.Name ?? "",
      size: item.ProductVariant?.size ?? null,
      colour: item.ProductVariant?.colour ?? null,
      image: primaryImage(item.ProductVariant),
      quantity: item.Quantity,
      price: Number(item.Price),
    })),
  };
};

export const getLastOrder = async (req, res) => {
  try {
    const order = await Orders.findOne({
      where: { UserId: req.user.id },
      order: [["Id", "DESC"]],
      attributes: [
        "OrderNo",
        "Address",
        "City",
        "State",
        "Postal Code",
        "details",
      ],
    });

    if (!order) return res.json({ order: null });

    res.json({
      order: {
        orderNo: order.OrderNo,
        name: order.details?.name ?? "",
        phone: order.details?.phone ?? "",
        address: order.Address,
        city: order.City,
        state: order.State,
        postalCode: order["Postal Code"],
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
      where: { Id: items.map((item) => item.variantId) },
    });
    const products = await Products.findAll({
      where: { Id: variants.map((variant) => variant.ProductId) },
      attributes: ["Id", "Name", "Price"],
    });

    const variantById = new Map(
      variants.map((variant) => [variant.Id, variant]),
    ); //hashmaps. fast lookup
    const productById = new Map(
      products.map((product) => [product.Id, product]),
    );

    const lines = items.map((item) => {
      const variant = variantById.get(item.variantId);
      const product = variant && productById.get(variant.ProductId);

      if (!product)
        throw fail(409, "An item in your cart is no longer available");
      if (variant.StockQuantity < item.quantity) {
        throw fail(
          409,
          variant.StockQuantity === 0
            ? `${product.Name} is out of stock`
            : `Only ${variant.StockQuantity} left of ${product.Name}`,
        );
      }
      return {
        variant,
        product,
        quantity: item.quantity,
        price: Number(product.Price),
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
      if (discount && discount.is_active) {
        const now = new Date();
        const startValid =
          !discount.start_at || new Date(discount.start_at) <= now;
        const endValid = !discount.end_at || new Date(discount.end_at) >= now;
        const limitValid =
          discount.usage_limit === null ||
          discount.usage_count < discount.usage_limit;
        const minOrderValid =
          discount.min_order_amount === null ||
          subtotal >= Number(discount.min_order_amount);

        if (startValid && endValid && limitValid && minOrderValid) {
          finalDiscountId = discount.Id;
          if (discount.value_type === "percentage") {
            finalDiscountAmount =
              Math.round(((subtotal * Number(discount.value)) / 100) * 100) /
              100;
          } else {
            finalDiscountAmount = Math.min(Number(discount.value), subtotal);
          }
          await discount.increment("usage_count", { by: 1 });
        }
      }
    }

    const totalAmount =
      Math.round((subtotal - finalDiscountAmount) * 100) / 100;

    const order = await Orders.create({
      UserId: user.Id,
      DiscountId: finalDiscountId,
      DiscountAmount: finalDiscountAmount,
      OrderNo: "PENDING",
      TotalAmount: totalAmount,
      Status: "confirmed",
      Address: address,
      City: city,
      State: state,
      "Postal Code": postalCode,
      details: { name, phone: phone || null },
    });

    const orderNumber = `VES-${order.Id + 100}`;
    await order.update({ OrderNo: orderNumber });

    await OrderItems.bulkCreate(
      lines.map((line) => ({
        OrderId: order.Id,
        ProductId: line.product.Id,
        VariantId: line.variant.Id,
        Quantity: line.quantity,
        Price: line.price,
      })),
    );

    for (const line of lines) {
      await line.variant.decrement("StockQuantity", { by: line.quantity });
    }

    await user.update({
      Name: name,
      Phone: phone || null,
      Address: address,
      City: city,
      State: state,
      "Postal Code": postalCode,
    });

    res.status(201).json({
      message: "Order confirmed",
      order: {
        id: order.Id,
        orderNo: order.OrderNo,
        total: Number(order.TotalAmount),
        status: order.Status,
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
      where: { UserId: req.user.id },
      include: HISTORY_INCLUDE,
      order: [["Id", "DESC"]],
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
      where: { Id: req.params.id, UserId: req.user.id },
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
      where: { Id: req.params.id, UserId: req.user.id },
      include: [{ model: OrderItems, attributes: ["VariantId", "Quantity"] }],
    });

    if (!order) throw fail(404, "Order not found");
    if (order.Status === "cancelled")
      throw fail(409, "This order is already cancelled");
    if (!CANCELLABLE.has(order.Status)) {
      throw fail(409, `A ${order.Status} order cannot be cancelled`);
    }

    await order.update({ Status: "cancelled" });

    if (order.DiscountId) {
      const discount = await Discounts.findByPk(order.DiscountId);
      if (discount) {
        await discount.decrement("usage_count", { by: 1 });
      }
    }

    for (const item of order.OrderItems) {
      if (!item.VariantId) continue;
      await ProductVariants.increment("StockQuantity", {
        by: item.Quantity,
        where: { Id: item.VariantId },
      });
    }

    res.json({
      message: "Order cancelled",
      order: { id: order.Id, orderNo: order.OrderNo, status: order.Status },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Cancel order error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
