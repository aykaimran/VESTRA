/**
 * Request validation middleware, built from a Joi schema.
 *
 * A factory: call it with a schema and it returns the middleware Express runs.
 * Mount it before the handler and the handler only ever sees input that already
 * satisfies the schema — no defensive if-checks needed inside it.
 *
 *   validate(schema)           -> validates req.body
 *   validate(schema, "query")  -> validates req.query
 *   validate(schema, "params") -> validates req.params
 *
 * Only "body" is used today (the auth routes take no query string or URL
 * params); the other two are here so routes that need them don't have to
 * reinvent this.
 *
 * Must be mounted after express.json(), which is what puts req.body there in
 * the first place — see server.js.
 */

export const validate = (schema, property = "body") => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false, // report every problem at once, not just the first
      stripUnknown: true, // silently drop fields the schema doesn't declare
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join("."),
        message: detail.message,
      }));

      return res.status(400).json({
        status: "fail",
        message: errors.map((e) => e.message).join(". "),
        errors,
      });
    }

    req[property] = value;
    next();
  };
};
