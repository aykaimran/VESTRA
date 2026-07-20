/**
 * Request validation middleware built from a Joi schema. Mount it before a
 * handler and the handler only ever sees input that already satisfies the
 * schema.
 */

export const validate = (schema, property = "body") => {
  return (req, res, next) => {
    let error;
    let value;
    try {
      ({ error, value } = schema.validate(req[property], {
        abortEarly: false, // report every problem at once, not just the first
        stripUnknown: true, // silently drop fields the schema doesn't declare
      }));
    } catch (err) {
      return next(err);
    }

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
