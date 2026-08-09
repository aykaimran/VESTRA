import Joi from "joi";
import { MAX_PAGINATION_LIMIT } from "../../constants/index.js";

export const paginationSchema = Joi.object({
  cursor: Joi.number().integer().min(0).allow(null).default(0).optional(),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(MAX_PAGINATION_LIMIT)
    .default(MAX_PAGINATION_LIMIT),
}).default({ limit: MAX_PAGINATION_LIMIT });
