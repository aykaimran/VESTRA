import { bulkImportRowSchema } from "../schema/bulkImport.js";

export const validateBulkRow = (rawRow) => {
  const { error, value } = bulkImportRowSchema.validate(rawRow, {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });

  const errors = error ? error.details.map((d) => d.message) : [];
  return { value, errors };
};

export const extractUniqueCodes = (records) => [
  ...new Set(
    records.map((r) => (r.code || "").trim().toUpperCase()).filter(Boolean),
  ),
];
