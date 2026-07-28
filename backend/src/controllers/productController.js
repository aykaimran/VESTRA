import * as productService from "../services/productService.js";

export const getProducts = async (req, res) => {
  try {
    const role = req.user?.role || "customer";
    const products = await productService.getProducts(role);
    res.json({ products });
  } catch (error) {
    console.error("Fetch products error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getProductById = async (req, res) => {
  try {
    const product = await productService.getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ product });
  } catch (error) {
    console.error("Fetch product error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
