/**
 * Service file for the reviews
 */
import { User, Products, Orders, Reviews } from "../models/index.js";
import { throwError } from "./errorService.js";
import { toAbsoluteImageUrl } from "../utils/imageUrl.js";

const createReview = async ({
  userId,
  productId,
  orderId,
  rating,
  title,
  description,
  images,
}) => {
  const details = {
    title: title || "",
    description: description || "",
    images: images || [],
  };

  const review = await Reviews.create({
    orderId,
    userId,
    productId,
    rating,
    details,
  });

  return review.id;
};

const getAllReviews = async ({
  cursor = 0,
  limit = 20,
  search = "",
  rating,
} = {}) => {
  const { QueryTypes } = await import("sequelize");
  const { default: sequelize } = await import("../config/db.js");

  const conditions = ["r.id > :cursor", "r.isDeleted = 0"];
  const replacements = { cursor, limit: limit + 1 };

  if (search) {
    conditions.push(`
    (p.name LIKE :search OR 
     u.name LIKE :search OR 
     u.email LIKE :search OR 
     o.orderNo LIKE :search)
  `);
    replacements.search = `%${search}%`;
  }

  if (rating) {
    conditions.push("r.rating = :rating");
    replacements.rating = Number(rating);
  }

  const whereClause = conditions.join(" AND ");
  const countReplacements = { ...replacements };
  delete countReplacements.limit;

  const [[{ total }], rows] = await Promise.all([
    sequelize.query(
      `SELECT COUNT(*) AS total FROM Reviews r
       LEFT JOIN Products p ON p.id = r.productId
       LEFT JOIN Users u ON u.id = r.userId
       LEFT JOIN Orders o ON o.id = r.orderId 
       WHERE ${whereClause}`,
      { replacements: countReplacements, type: QueryTypes.SELECT },
    ),
    sequelize.query(
      `SELECT r.id, r.productId, r.orderId, r.userId, r.rating, r.details,
              r.createdAt, p.name AS productName, p.code AS productCode,
              o.orderNo, u.name AS userName, u.email AS userEmail
       FROM Reviews r
       LEFT JOIN Products p ON p.id = r.productId
       LEFT JOIN Orders o ON o.id = r.orderId
       LEFT JOIN Users u ON u.id = r.userId
       WHERE ${whereClause}
       ORDER BY r.id ASC
       LIMIT :limit`,
      { replacements, type: QueryTypes.SELECT },
    ),
  ]);

  const shaped = rows.map((review) => {
    let details = {};
    try {
      details =
        typeof review.details === "string"
          ? JSON.parse(review.details)
          : (review.details ?? {});
    } catch {
      details = {};
    }
    const images = (details.images || []).map((img) => toAbsoluteImageUrl(img));
    return {
      id: review.id,
      productId: review.productId,
      productName: review.productName || "Product",
      productCode: review.productCode ?? null,
      orderId: review.orderId,
      orderNo: review.orderNo || "Order",
      userId: review.userId,
      userName: review.userName || "Anonymous",
      userEmail: review.userEmail || "",
      rating: review.rating,
      title: details.title || "",
      description: details.description || "",
      images,
      createdAt: review.createdAt,
    };
  });

  return { rows: shaped, total: Number(total) };
};

const deleteReview = async (id) => {
  const review = await Reviews.findByPk(id);
  if (!review) {
    throwError(404, "Review not found.");
  }
  review.isDeleted = true;
  await review.save();
  return true;
};

export { createReview, getAllReviews, deleteReview };
