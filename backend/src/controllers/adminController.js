/**
 * Admin catalogue controllers: the stock overview, stock adjustments, and image
 * uploads. Every handler here sits behind requireAuth + requireAdmin — none of
 * them re-check the role, so they must never be mounted without it.
 */

import { QueryTypes } from "sequelize";

import sequelize from "../config/db.js";
import { toAbsoluteImageUrl } from "../utils/imageUrl.js";
import config from "../config/config.js";

const OVERVIEW_SQL = `
  SELECT p.Id AS productId, p.Name AS name, p.Category AS category, p.Price AS price,
         p.Description AS description,
         v.Id AS variantId, v.size AS size, v.colour AS colour, v.StockQuantity AS stock,
         i.Id AS imageId, i.Image_url AS imageUrl, i.display_order AS displayOrder
  FROM Products p
  LEFT JOIN ProductVariants v ON v.ProductId = p.Id
  LEFT JOIN ProductImage i ON i.variantId = v.Id
  ORDER BY p.Id, v.Id, i.display_order
`;

const ORDERS_SQL = `
  SELECT o.Id AS id, o.OrderNo AS orderNo, o.TotalAmount AS total, o.Status AS status,
         o.createdAt AS placedAt, o.Address AS address, o.City AS city, o.State AS state,
         o.\`Postal Code\` AS postalCode, o.details AS details,
         u.Email AS customerEmail,
         COUNT(oi.Id) AS lineCount,
         COALESCE(SUM(oi.Quantity), 0) AS unitCount
  FROM Orders o
  LEFT JOIN User u ON u.Id = o.UserId
  LEFT JOIN OrderItems oi ON oi.OrderId = o.Id
  GROUP BY o.Id, u.Email
  ORDER BY o.Id DESC
`;

const ORDER_ITEMS_SQL = `
  SELECT oi.OrderId AS orderId, oi.Id AS id, oi.Quantity AS quantity, oi.Price AS price,
         p.Id AS productId, p.Name AS name,
         v.size AS size, v.colour AS colour
  FROM OrderItems oi
  LEFT JOIN Products p ON p.Id = oi.ProductId
  LEFT JOIN ProductVariants v ON v.Id = oi.VariantId
  ORDER BY oi.Id
`;

const VARIANT_SQL = `
  SELECT Id AS id, ProductId AS productId, size, colour, StockQuantity AS stock
  FROM ProductVariants
  WHERE Id = :id
`;

const SLOT_SQL = `
  SELECT v.Id AS variantId, i.Id AS imageId
  FROM ProductVariants v
  LEFT JOIN ProductImage i ON i.variantId = v.Id AND i.display_order = :displayOrder
  WHERE v.Id = :variantId
`;

const groupRows = (rows) => {
  const products = new Map();
  const variants = new Map();

  for (const row of rows) {
    if (!products.has(row.productId)) {
      products.set(row.productId, {
        id: row.productId,
        name: row.name,
        category: row.category,
        price: Number(row.price),
        description: row.description,
        stock: 0,
        variants: [],
      });
    }
    const product = products.get(row.productId);

    if (row.variantId && !variants.has(row.variantId)) {
      const variant = {
        id: row.variantId,
        size: row.size,
        colour: row.colour,
        stock: row.stock ?? 0,
        images: [],
      };
      variants.set(row.variantId, variant);
      product.variants.push(variant);
      product.stock += variant.stock;
    }

    if (row.imageId) {
      variants.get(row.variantId).images.push({
        id: row.imageId,
        url: toAbsoluteImageUrl(row.imageUrl),
        displayOrder: row.displayOrder,
      });
    }
  }

  return [...products.values()];
};

export const getStockOverview = async (req, res) => {
  try {
    const rows = await sequelize.query(OVERVIEW_SQL, {
      type: QueryTypes.SELECT,
    });
    res.json({ products: groupRows(rows) });
  } catch (error) {
    console.error("Fetch stock overview error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateVariantStock = async (req, res) => {
  try {
    const { delta, stock } = req.body;
    const { id } = req.params;
    const isDelta = delta !== undefined;

    const [, changed] = await sequelize.query(
      isDelta
        ? `UPDATE ProductVariants SET StockQuantity = StockQuantity + :delta
           WHERE Id = :id AND StockQuantity + :delta >= 0`
        : `UPDATE ProductVariants SET StockQuantity = :stock WHERE Id = :id`,
      {
        replacements: { id, delta: delta ?? null, stock: stock ?? null },
        type: QueryTypes.UPDATE,
      },
    );

    const [variant] = await sequelize.query(VARIANT_SQL, {
      replacements: { id },
      type: QueryTypes.SELECT,
    });

    if (!variant) return res.status(404).json({ message: "Variant not found" });

    if (isDelta && !changed) {
      return res.status(409).json({
        message:
          variant.stock === 0
            ? "That variant is already at zero"
            : `Only ${variant.stock} in stock`,
      });
    }

    res.json({ message: "Stock updated", variant });
  } catch (error) {
    console.error("Update stock error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const addVariantImage = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ message: "Choose an image to upload" });

    const { variantId, displayOrder } = req.body;

    const [slot] = await sequelize.query(SLOT_SQL, {
      replacements: { variantId, displayOrder },
      type: QueryTypes.SELECT,
    });

    if (!slot) return res.status(404).json({ message: "Variant not found" });
    if (slot.imageId) {
      return res
        .status(409)
        .json({ message: `Position ${displayOrder} already has an image` });
    }

    const imageUrl = `${config.uploads.route}/${req.file.filename}`;
    const [imageId] = await sequelize.query(
      `INSERT INTO ProductImage (variantId, Image_url, display_order)
       VALUES (:variantId, :imageUrl, :displayOrder)`,
      {
        replacements: { variantId, imageUrl, displayOrder },
        type: QueryTypes.INSERT,
      },
    );

    res.status(201).json({
      message: "Image uploaded",
      image: {
        id: imageId,
        variantId,
        url: toAbsoluteImageUrl(imageUrl),
        displayOrder,
      },
    });
  } catch (error) {
    console.error("Upload image error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createProduct = async (req, res) => {
  try {
    const { name, category, price, description, variants } = req.body;

    const [productId] = await sequelize.query(
      `INSERT INTO Products (Name, Description, Category, Price)
       VALUES (:name, :description, :category, :price)`,
      {
        replacements: {
          name,
          description: description || null,
          category,
          price,
        },
        type: QueryTypes.INSERT,
      },
    );

    for (const entry of variants) {
      await sequelize.query(
        `INSERT INTO ProductVariants (ProductId, size, colour, StockQuantity)
         VALUES (:productId, :size, :colour, :stock)`,
        {
          replacements: {
            productId: productId,
            size: entry.size || null,
            colour: entry.colour || null,
            stock: entry.stock ?? 0,
          },
          type: QueryTypes.INSERT,
        },
      );
    }

    const rows = await sequelize.query(
      `SELECT Id AS id, size, colour, StockQuantity AS stock
       FROM ProductVariants WHERE ProductId = :productId ORDER BY Id`,
      { replacements: { productId }, type: QueryTypes.SELECT },
    );

    res.status(201).json({
      message: "Product created",
      product: {
        id: productId,
        name,
        category,
        price: Number(price),
        description: description || null,
        stock: rows.reduce((total, row) => total + row.stock, 0),
        variants: rows.map((row) => ({ ...row, images: [] })),
      },
    });
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Adds one variant to a product that already exists — the counterpart to the
 * variants createProduct writes, for a colourway or size that only appears
 * later.
 *
 * There is no unique key on (ProductId, size, colour), but the storefront's
 * selector treats that pair as the identity of a choice: two variants sharing
 * it would render as one button that can only ever resolve to the first. The
 * duplicate is refused here rather than left for the shop to trip over.
 */
export const addProductVariant = async (req, res) => {
  try {
    const { id } = req.params;
    const size = req.body.size || null;
    const colour = req.body.colour || null;
    const stock = req.body.stock ?? 0;

    const [product] = await sequelize.query(
      `SELECT Id AS id FROM Products WHERE Id = :id`,
      {
        replacements: { id },
        type: QueryTypes.SELECT,
      },
    );

    if (!product) return res.status(404).json({ message: "Product not found" });

    // `<=>` rather than `=`: size and colour are nullable, and a plain
    // comparison against NULL is never true, so the single-variant case would
    // duplicate itself freely.
    const [clash] = await sequelize.query(
      `SELECT Id AS id FROM ProductVariants
       WHERE ProductId = :id AND size <=> :size AND colour <=> :colour`,
      { replacements: { id, size, colour }, type: QueryTypes.SELECT },
    );

    if (clash) {
      return res.status(409).json({
        message:
          "That size and colour combination already exists on this product",
      });
    }

    const [variantId] = await sequelize.query(
      `INSERT INTO ProductVariants (ProductId, size, colour, StockQuantity)
       VALUES (:id, :size, :colour, :stock)`,
      { replacements: { id, size, colour, stock }, type: QueryTypes.INSERT },
    );

    res.status(201).json({
      message: "Variant added",
      variant: {
        id: variantId,
        productId: Number(id),
        size,
        colour,
        stock,
        images: [],
      },
    });
  } catch (error) {
    console.error("Add variant error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const PRODUCT_COLUMNS = {
  name: "Name",
  category: "Category",
  price: "Price",
  description: "Description",
};

export const updateProduct = async (req, res) => {
  try {
    const sent = Object.keys(PRODUCT_COLUMNS).filter(
      (field) => req.body[field] !== undefined,
    );
    const assignments = sent
      .map((field) => `${PRODUCT_COLUMNS[field]} = :${field}`)
      .join(", ");

    const replacements = { id: req.params.id };
    for (const field of sent) {
      replacements[field] =
        field === "description" ? req.body[field] || null : req.body[field];
    }

    await sequelize.query(`UPDATE Products SET ${assignments} WHERE Id = :id`, {
      replacements,
      type: QueryTypes.UPDATE,
    });

    const [product] = await sequelize.query(
      `SELECT Id AS id, Name AS name, Category AS category, Price AS price, Description AS description
       FROM Products WHERE Id = :id`,
      { replacements: { id: req.params.id }, type: QueryTypes.SELECT },
    );

    if (!product) return res.status(404).json({ message: "Product not found" });

    res.json({
      message: "Product updated",
      product: { ...product, price: Number(product.price) },
    });
  } catch (error) {
    console.error("Update product error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const [product] = await sequelize.query(
      `SELECT p.Id AS id, p.Name AS name, COUNT(oi.Id) AS orderedCount
       FROM Products p
       LEFT JOIN OrderItems oi ON oi.ProductId = p.Id
       WHERE p.Id = :id
       GROUP BY p.Id, p.Name`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );

    if (!product) return res.status(404).json({ message: "Product not found" });

    const ordered = Number(product.orderedCount);
    if (ordered > 0) {
      return res.status(409).json({
        message: `${product.name} appears on ${ordered} order line${ordered === 1 ? "" : "s"} and cannot be deleted. Set its stock to zero to take it off sale.`,
      });
    }

    await sequelize.query(`DELETE FROM Products WHERE Id = :id`, {
      replacements: { id },
      type: QueryTypes.DELETE,
    });

    res.json({ message: "Product deleted", id: Number(id) });
  } catch (error) {
    console.error("Delete product error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getOrders = async (req, res) => {
  try {
    const [orders, items] = await Promise.all([
      sequelize.query(ORDERS_SQL, { type: QueryTypes.SELECT }),
      sequelize.query(ORDER_ITEMS_SQL, { type: QueryTypes.SELECT }),
    ]);

    const byOrder = new Map();
    for (const item of items) {
      if (!byOrder.has(item.orderId)) byOrder.set(item.orderId, []);
      byOrder.get(item.orderId).push({
        id: item.id,
        productId: item.productId,
        name: item.name ?? "(product removed)",
        size: item.size,
        colour: item.colour,
        quantity: item.quantity,
        price: Number(item.price),
      });
    }

    res.json({
      orders: orders.map((order) => ({
        id: order.id,
        orderNo: order.orderNo,
        total: Number(order.total),
        status: order.status,
        placedAt: order.placedAt,
        customerName: order.details?.name || "—",
        customerEmail: order.customerEmail ?? "(account deleted)",
        phone: order.details?.phone || "",
        city: order.city,
        address: [order.address, order.city, order.state, order.postalCode]
          .filter(Boolean)
          .join(", "),
        lineCount: Number(order.lineCount),
        unitCount: Number(order.unitCount),
        items: byOrder.get(order.id) ?? [],
      })),
    });
  } catch (error) {
    console.error("Fetch admin orders error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;

    await sequelize.query(`UPDATE Orders SET Status = :status WHERE Id = :id`, {
      replacements: { id, status: req.body.status },
      type: QueryTypes.UPDATE,
    });

    const [order] = await sequelize.query(
      `SELECT Id AS id, OrderNo AS orderNo, Status AS status FROM Orders WHERE Id = :id`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );

    if (!order) return res.status(404).json({ message: "Order not found" });

    res.json({ message: "Order updated", order });
  } catch (error) {
    console.error("Update order status error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
