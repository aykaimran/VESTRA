import * as orderService from "../services/orderService.js";

export const getLastOrder = async (req, res) => {
  try {
    const order = await orderService.getLastOrder(req.user.id);
    res.json({ order });
  } catch (error) {
    console.error("Fetch last order error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createOrder = async (req, res) => {
  try {
    const order = await orderService.createOrder(req.user.id, req.body);
    res.status(201).json({
      message: "Order confirmed",
      order,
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
    const role = req.user.role;
    const orders = await orderService.getOrders(role, req.user.id);
    res.json({ orders });
  } catch (error) {
    console.error("Fetch orders error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await orderService.getOrderById(req.params.id, req.user.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.json({ order });
  } catch (error) {
    console.error("Fetch order error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const order = await orderService.cancelOrder(req.params.id, req.user.id);
    res.json({
      message: "Order cancelled",
      order,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Cancel order error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
