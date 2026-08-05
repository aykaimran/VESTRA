/**
 * Middleware to parse multipart form fields (converting stringified JSON
 * and numeric types) for product creation.
 */

export function parseProductCreation(req, res, next) {
  try {
    if (req.body.price !== undefined) req.body.price = Number(req.body.price);
    if (req.body.categoryId !== undefined)
      req.body.categoryId = Number(req.body.categoryId);
    if (typeof req.body.details === "string")
      req.body.details = JSON.parse(req.body.details);
    if (typeof req.body.variants === "string")
      req.body.variants = JSON.parse(req.body.variants);
  } catch (e) {
    return res
      .status(400)
      .json({ message: "Invalid format in product fields" });
  }
  next();
}
