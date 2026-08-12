import { throwError } from "./errorService.js";
import { getCategoryMap } from "./categoryService.js";
import {
  getExistingProductsByCodes,
  getExistingVariantsByProductIds,
  createProducts,
  createVariants,
  getProductsWithVariantsByIds,
} from "./productService.js";
import { validateBulkRow } from "../utils/validators.js";
import { saveRowImages } from "./uploadService.js";
import { createProduct as seedMilvus } from "./knowledgeService.js";

const buildExistingMaps = async (uniqueCodes) => {
  const existingProducts = await getExistingProductsByCodes(uniqueCodes);
  const productMap = new Map(existingProducts.map((p) => [p.code, p]));
  //gives hte result in the form [['ABC123', {id:101,...}], ['XYZ789', {id:102,...}]]

  const existingVariants = await getExistingVariantsByProductIds(
    existingProducts.map((p) => p.id),
  );
  const variantSet = new Set( //made to store unique variant keys for quick lookup and checking duplicates
    existingVariants.map((v) => `${v.productId}_${v.sizeNorm}_${v.colourNorm}`),
  );

  return { productMap, variantSet };
};

const isVariantDuplicate = (variantSet, batchVariantSet, key) =>
  variantSet.has(key) || batchVariantSet.has(key);

const applyBusinessRules = (
  row,
  { categoryMap, productMap, variantSet, batchProductsMap, batchVariantSet },
) => {
  const errors = [];
  const isInDb = productMap.has(row.code);
  const isInBatch = batchProductsMap.has(row.code);
  const isExisting = isInDb || isInBatch;

  if (!isExisting) {
    if (!row.name) errors.push("Product name is required for new products");
    if (!row.category) {
      errors.push("Category is required for new products");
    } else if (!categoryMap.has(row.category.toLowerCase())) {
      errors.push(`Category "${row.category}" does not exist in database`);
    }
    if (row.price === undefined || row.price === null || row.price === "") {
      errors.push("Price is required for new products");
    }
  } else if (row.category && !categoryMap.has(row.category.toLowerCase())) {
    errors.push(`Category "${row.category}" does not exist in database`);
  }

  const dbProductId = isInDb ? productMap.get(row.code).id : null;
  const variantKey = dbProductId //gets actual db id of product
    ? `${dbProductId}_${row.size}_${row.colour.toLowerCase()}`
    : `${row.code}_${row.size}_${row.colour.toLowerCase()}`;

  if (isVariantDuplicate(variantSet, batchVariantSet, variantKey)) {
    errors.push(
      `Variant with size "${row.size}" and colour "${row.colour}" already exists for product "${row.code}"`,
    );
  }

  return { errors, isExisting, variantKey };
};

const resolveImages = (imagesList, zipImageMap) => {
  const found = [];
  const missing = [];

  for (const imgName of imagesList) {
    //split by / or \ to get the last part of the path, then convert to lowercase for case-insensitive matching
    //and also .pop to get the last element of the array after splitting ie. the actual filename
    const entry = zipImageMap?.get(imgName.split(/[\\/]/).pop().toLowerCase());

    entry
      ? found.push({ originalName: imgName, entry })
      : missing.push(imgName);
  }

  return { found, missing };
};

const persistRows = async (validRows, batchProductsMap, productMap) => {
  const rowsWithImages = validRows.map((row) => ({
    ...row,
    imagesJson: saveRowImages(row.foundImages),
  }));

  const newRows = rowsWithImages.filter((r) => r.isNewProduct);
  const existingRows = rowsWithImages.filter((r) => !r.isNewProduct);
  const newProductIds = [];
  const newProductIdsMap = new Map();
  let createdProductsCount = 0;
  let createdVariantsCount = 0;

  if (newRows.length > 0) {
    const productsData = newRows.map((row) => {
      const p = batchProductsMap.get(row.code);
      return {
        code: p.code,
        name: p.name,
        description: p.description || null,
        categoryId: p.categoryId,
        price: p.price,
        details: p.details || { tags: [], isBulkImport: true },
      };
    });

    const insertedIds = await createProducts(productsData);
    newRows.forEach((row, i) => {
      newProductIdsMap.set(row.code, insertedIds[i]); //code and id of newly created product
      newProductIds.push(insertedIds[i]);
      createdProductsCount++;
    });

    await createVariants(
      newRows.map((row, i) => toVariantPayload(insertedIds[i], row)), //create arr of objects with productId, size, colour, stockQuantity, images
    ); // the productId is the id of the newly created product, which is insertedIds[i]
    createdVariantsCount += newRows.length;
  }

  if (existingRows.length > 0) {
    //for existing products, we need to create variants for them
    const variantsData = existingRows
      .map((row) => {
        const productId =
          productMap.get(row.code)?.id || newProductIdsMap.get(row.code);
        return productId ? toVariantPayload(productId, row) : null;
      })
      .filter(Boolean);

    if (variantsData.length > 0) {
      await createVariants(variantsData);
      createdVariantsCount += variantsData.length;
    }
  }

  return { createdProductsCount, createdVariantsCount, newProductIds };
};

const toVariantPayload = (productId, row) => ({
  productId,
  size: row.size || null,
  colour: row.colour || null,
  stockQuantity: row.stock || 0,
  images: row.imagesJson || [],
});

const buildResponse = (records, validRows, invalidRows, counts) => {
  const issues = [
    ...invalidRows.map((r) => ({
      row: r.row,
      code: r.code,
      status: "Failed",
      details: r.error,
    })),
    ...validRows
      .filter((r) => r.warnings.length > 0)
      .map((r) => ({
        row: r.row,
        code: r.code,
        status: "Succeeded",
        details: r.warnings.join(" | "),
      })),
  ].sort((a, b) => a.row - b.row);

  return {
    summary: {
      totalRows: records.length,
      successCount: validRows.length,
      failedCount: invalidRows.length,
      warningCount: validRows.reduce((n, r) => n + r.warnings.length, 0),
      ...counts,
    },
    issues,
    reportCsvHeaders: ["Original Row", "Code", "Status", "Errors / Warnings"],
  };
};
const extractUniqueCodes = (records) => [
  ...new Set(
    records.map((r) => (r.code || "").trim().toUpperCase()).filter(Boolean),
  ),
];

export const processBulkImport = async (records, zipImageMap) => {
  if (!records?.length) throwError(400, "No records provided for import");

  const categoryMap = await getCategoryMap();
  const { productMap, variantSet } = await buildExistingMaps(
    extractUniqueCodes(records),
  );

  const validRows = [];
  const invalidRows = [];
  const batchProductsMap = new Map();
  const batchVariantSet = new Set();

  for (let i = 0; i < records.length; i++) {
    const rowIndex = i + 1;

    //structural validation via Joi
    const { value: row, errors: schemaErrors } = validateBulkRow(records[i]);
    if (schemaErrors.length > 0) {
      invalidRows.push({
        row: rowIndex,
        code: records[i].code || "N/A",
        errors: schemaErrors,
        error: schemaErrors.join("; "),
      });
      continue;
    }

    //business-rule validation
    const {
      errors: bizErrors,
      isExisting,
      variantKey,
    } = applyBusinessRules(row, {
      categoryMap,
      productMap,
      variantSet,
      batchProductsMap,
      batchVariantSet,
    });

    //image resolution
    const { found: foundImages, missing: missingImages } = resolveImages(
      row.images,
      zipImageMap,
    );

    if (foundImages.length === 0) {
      bizErrors.push(
        "At least 1 image specified in CSV must be present in the ZIP file",
      );
    }

    if (bizErrors.length > 0) {
      invalidRows.push({
        row: rowIndex,
        code: row.code,
        errors: bizErrors,
        error: bizErrors.join("; "),
      });
      continue;
    }

    //track batch state
    batchVariantSet.add(variantKey);
    if (!isExisting) {
      batchProductsMap.set(row.code, {
        code: row.code,
        name: row.name,
        categoryId: categoryMap.get(row.category.toLowerCase()),
        price: row.price,
        description: row.description,
        tags: row.tags,
        details: { tags: row.tags, isBulkImport: true },
      });
    }

    const warnings =
      missingImages.length > 0
        ? [
            `${missingImages.length} image(s) missing from ZIP: ${missingImages.join(", ")}`,
          ]
        : [];

    validRows.push({
      ...row,
      row: rowIndex,
      foundImages,
      warnings,
      isNewProduct: !isExisting,
    });
  }

  const counts =
    validRows.length > 0
      ? await persistRows(validRows, batchProductsMap, productMap)
      : { createdProductsCount: 0, createdVariantsCount: 0, newProductIds: [] };

  if (counts.newProductIds.length > 0) {
    getProductsWithVariantsByIds(counts.newProductIds)
      .then((products) => Promise.all(products.map(seedMilvus)))
      //for every product, we call seedMilvus which will create a partition and create the product and its variants in Milvus
      .then(() =>
        console.log(
          `Milvus: indexed ${counts.newProductIds.length} bulk-imported product(s)`,
        ),
      )
      .catch((err) => console.error("Milvus bulk-import seeding failed:", err));
  }

  return buildResponse(records, validRows, invalidRows, counts);
};
