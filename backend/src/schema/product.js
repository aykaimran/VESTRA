/**
 * Joi schemas for the catalogue routes. The catalogue is read-only over the
 * API, so the only thing to validate is the id in the path.
 */

import Joi from "joi";

import { idParam } from "./shared/fields.js";

export const productIdSchema = Joi.object({
  id: idParam("Product"),
});
