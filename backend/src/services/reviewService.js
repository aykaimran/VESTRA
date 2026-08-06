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

const getAllReviews = async () => {
  const list = await Reviews.findAll({
    where: { isDeleted: false },
    include: [
      { model: User, attributes: ["name", "email"] },
      { model: Products, attributes: ["name", "code"] },
      { model: Orders, attributes: ["orderNo"] },
    ],
    order: [["id", "DESC"]],
  });

  return list.map((review) => {
    const details = review.details || {};
    const images = (details.images || []).map((img) => {
      return toAbsoluteImageUrl(img);
    });

    return {
      id: review.id,
      productId: review.productId,
      productName: review.Product?.name || "Product",
      productCode: review.Product?.code ?? null,
      orderId: review.orderId,
      orderNo: review.Order?.orderNo || "Order",
      userId: review.userId,
      userName: review.User?.name || "Anonymous",
      userEmail: review.User?.email || "",
      rating: review.rating,
      title: details.title || "",
      description: details.description || "",
      images: images,
      createdAt: review.createdAt,
    };
  });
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
