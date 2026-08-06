/**
 * Registers an HTTP QUERY method handler on an Express router, since Express
 * does not expose router.query(). Body is parsed normally by express.json().
 */

const queryRoute = (router, path, ...handlers) => {
  router.all(
    path,
    (req, res, next) => {
      if (req.method !== "QUERY")
        return res.status(405).json({ message: "Method Not Allowed" });
      next();
    },
    ...handlers,
  );
};

export { queryRoute };
