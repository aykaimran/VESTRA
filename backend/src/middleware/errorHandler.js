/**
 * Last-resort error handler, for anything thrown before a route could answer —
 * most often express.json() refusing a malformed body.
 *
 */

export const errorHandler = (error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ message: "The request body is not valid JSON" });
  }

  console.error("Unhandled error:", error);
  res.status(error.status ?? 500).json({ message: "Internal server error" });
};

export default errorHandler;
