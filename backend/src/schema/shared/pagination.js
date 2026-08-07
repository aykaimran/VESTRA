import Joi from "joi";
import config from "../../config/config.js";

const MAX_LIMIT = config.pagination.maxLimit;

export const paginationSchema = Joi.object({
  cursor: Joi.number().integer().min(0).default(0),
  limit: Joi.number().integer().min(1).max(MAX_LIMIT).default(MAX_LIMIT),
}).default({ cursor: 0, limit: MAX_LIMIT });
