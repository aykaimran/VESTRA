/**
 * Checkout. There is no payment gateway: confirming the form IS the order, which
 * is why a new row lands on `confirmed` rather than `pending`.
 *
 * The client sends variant ids and quantities and nothing else — no prices, no
 * names. Everything chargeable is re-read from the database here, because the
 * cart it came from lives in the browser's localStorage (see the frontend's
 * CartContext): its prices are a snapshot taken when the item was added, they go
 * stale on their own, and a user can edit them by hand either way. A price that
 * arrived in the request body would be a price the customer chose.
 *
 * The writes run one after another, unwrapped — this is a personal project, and
 * the checkout is one person at a time. Two things follow if it ever stops being
 * that. A failure partway leaves whatever came before it, so an order can end up
 * with no items or with its stock never taken; and nothing holds the rows between
 * the stock check and the decrement, so two simultaneous orders for the last unit
 * would both pass the check. Everything that can reject the order is checked
 * before the first write, which is what keeps a rejected one from leaving a mess.
 *
 * getLastOrder is separate: it hands a returning customer's last delivery
 * details back to the checkout form, which offers to fill them in.
 */

import { User, Orders, OrderItems, Products, ProductVariants } from "../models/index.js";

const fail = (status, message) => Object.assign(new Error(message), { status });

const generateOrderNo = () =>
  `ORD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

export const getLastOrder = async (req, res) => {
  try {
    const order = await Orders.findOne({
      where: { UserId: req.user.id },
      order: [["Id", "DESC"]],
      attributes: ["OrderNo", "Address", "City", "State", "Postal Code", "details"],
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
    const { name, phone, address, city, state, postalCode, items } = req.body;

    const user = await User.findByPk(req.user.id);
    if (!user) throw fail(401, "Account no longer exists");

    const variants = await ProductVariants.findAll({
      where: { Id: items.map((item) => item.variantId) },
    });
    const products = await Products.findAll({
      where: { Id: variants.map((variant) => variant.ProductId) },
      attributes: ["Id", "Name", "Price"],
    });

    const variantById = new Map(variants.map((variant) => [variant.Id, variant])); //hashmaps. fast lookup
    const productById = new Map(products.map((product) => [product.Id, product]));

    const lines = items.map((item) => {
      const variant = variantById.get(item.variantId);
      const product = variant && productById.get(variant.ProductId);

      if (!product) throw fail(409, "An item in your cart is no longer available");
      if (variant.StockQuantity < item.quantity) {
        throw fail(
          409,
          variant.StockQuantity === 0 ? `${product.Name} is out of stock` : `Only ${variant.StockQuantity} left of ${product.Name}`
        );
      }
      return { variant, product, quantity: item.quantity, price: Number(product.Price) };
    });

    const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    const order = await Orders.create({
      UserId: user.Id,
      OrderNo: generateOrderNo(),
      TotalAmount: total,
      Status: "confirmed",
      Address: address,
      City: city,
      State: state,
      "Postal Code": postalCode,
      details: { name, phone: phone || null },
    });

    await OrderItems.bulkCreate(
      lines.map((line) => ({
        OrderId: order.Id,
        ProductId: line.product.Id,
        VariantId: line.variant.Id,
        Quantity: line.quantity,
        Price: line.price,
      }))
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
