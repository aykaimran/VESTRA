import * as discountService from "../services/discountService.js";

export const getDiscounts = async (req, res) => {
  try {
    const data = await discountService.getDiscounts();
    res.json(data);
  } catch (error) {
    console.error("Fetch discounts error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createDiscount = async (req, res) => {
  try {
    const discount = await discountService.createDiscount(req.body);
    res.status(201).json({
      message: "Discount created",
      discount,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Create discount error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateDiscount = async (req, res) => {
  try {
    const discount = await discountService.updateDiscount(
      req.params.id,
      req.body,
    );
    res.json({
      message: "Discount updated",
      discount,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Update discount error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteDiscount = async (req, res) => {
  try {
    await discountService.deleteDiscount(req.params.id);
    res.json({ message: "Discount deleted" });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Delete discount error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const validateDiscount = async (req, res) => {
  const { couponCode, cartTotal } = req.body;
  try {
    const data = await discountService.validateDiscount(couponCode, cartTotal);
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
    console.error("Validate discount error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getAutomaticDiscount = async (req, res) => {
  const cartTotal = Number(req.query.cartTotal) || 0;
  try {
    const data = await discountService.getAutomaticDiscount(cartTotal);
    if (!data) {
      return res.json({ discount: null });
    }
    res.json(data);
  } catch (error) {
    console.error("Get automatic discount error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
