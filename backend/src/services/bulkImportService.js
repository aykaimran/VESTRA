/**
 * Bulk product import service. Parses CSV + ZIP files, validates rows,
 * checks for duplicate codes and variant size/colour combinations,
 * processes images with UUIDs, and inserts data into the database in bulk.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import AdmZip from "adm-zip";
import { parse } from "csv-parse/sync";
import { QueryTypes } from "sequelize";
import sequelize from "../config/db.js";
import config from "../config/config.js";
import { throwError } from "./errorService.js";

const clothesUploadDir = path.join(config.uploads.dir, "clothes");
fs.mkdirSync(clothesUploadDir, { recursive: true });

export const processBulkImport = async ({ csvFile, zipFile }) => {
  if (!csvFile || !csvFile.buffer || csvFile.size === 0) {
    throwError(400, "CSV file is required and cannot be empty");
  }
  if (!zipFile || !zipFile.buffer || zipFile.size === 0) {
    throwError(400, "ZIP file is required and cannot be empty");
  }

  const csvExt = path.extname(csvFile.originalname || "").toLowerCase();
  if (csvExt !== ".csv") {
    throwError(400, "First file must be a .csv file");
  }

  const zipExt = path.extname(zipFile.originalname || "").toLowerCase();
  if (zipExt !== ".zip") {
    throwError(400, "Second file must be a .zip file");
  }

  //extract ZIP contents in memory
  let zip;
  try {
    zip = new AdmZip(zipFile.buffer);
  } catch {
    throwError(
      400,
      "Failed to read ZIP archive. Please ensure it is a valid .zip file",
    );
  }

  const zipEntries = zip.getEntries();
  const zipImageMap = new Map();
  for (const entry of zipEntries) {
    if (!entry.isDirectory) {
      const baseName = path.basename(entry.entryName).toLowerCase();
      zipImageMap.set(baseName, entry);
    }
  }

  //parse CSV
  let records;
  try {
    records = parse(csvFile.buffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  } catch (err) {
    throwError(400, `CSV parse error: ${err.message}`);
  }

  if (!Array.isArray(records) || records.length === 0) {
    throwError(400, "CSV file contains no data rows");
  }

  //prefetch existing Categories, Products, and ProductVariants
  const categories = await sequelize.query(
    `SELECT id, LOWER(name) AS nameLower FROM Categories`,
    { type: QueryTypes.SELECT },
  );
  const categoryMap = new Map(categories.map((c) => [c.nameLower, c.id]));

  const rawCodes = records
    .map((r) =>
      (r.code || r.Code || r.product_code || r.productCode || "")
        .trim()
        .toUpperCase(),
    )
    .filter(Boolean);
  const uniqueCodes = [...new Set(rawCodes)];

  let existingProducts = [];
  if (uniqueCodes.length > 0) {
    existingProducts = await sequelize.query(
      `SELECT id, code, categoryId, details FROM Products WHERE code IN (:codes)`,
      { replacements: { codes: uniqueCodes }, type: QueryTypes.SELECT },
    );
  }
  const existingProductMap = new Map(existingProducts.map((p) => [p.code, p]));

  const existingProductIds = existingProducts.map((p) => p.id);
  let existingVariants = [];
  if (existingProductIds.length > 0) {
    existingVariants = await sequelize.query(
      `SELECT id, productId, UPPER(TRIM(COALESCE(size, ''))) AS sizeNorm, LOWER(TRIM(COALESCE(colour, ''))) AS colourNorm FROM ProductVariants WHERE productId IN (:ids)`,
      { replacements: { ids: existingProductIds }, type: QueryTypes.SELECT },
    );
  }
  const existingVariantSet = new Set(
    existingVariants.map((v) => `${v.productId}_${v.sizeNorm}_${v.colourNorm}`),
  );

  //row-by-Row Scan & Comprehensive Error Gathering
  const validRows = [];
  const invalidRows = [];
  const batchProductsMap = new Map();
  const batchVariantSet = new Set();

  for (let i = 0; i < records.length; i++) {
    const rawRow = records[i];
    const rowIndex = i + 1;
    const code = (
      rawRow.code ||
      rawRow.Code ||
      rawRow.product_code ||
      rawRow.productCode ||
      ""
    )
      .trim()
      .toUpperCase();

    const name = (
      rawRow.name ||
      rawRow.Name ||
      rawRow.product_name ||
      rawRow.productName ||
      ""
    ).trim();

    const category = (
      rawRow.category ||
      rawRow.Category ||
      rawRow.category_name ||
      rawRow.categoryName ||
      ""
    ).trim();

    const priceRaw = rawRow.price || rawRow.Price;
    const description = (rawRow.description || rawRow.Description || "").trim();
    const size = (rawRow.size || rawRow.Size || "").trim();
    const sizeUpper = size.toUpperCase();
    const colour = (
      rawRow.colour ||
      rawRow.Colour ||
      rawRow.color ||
      rawRow.Color ||
      ""
    ).trim();

    const stockRaw =
      rawRow.stock ||
      rawRow.Stock ||
      rawRow.stock_quantity ||
      rawRow.stockQuantity ||
      0;
    const stock = Math.max(0, parseInt(stockRaw, 10) || 0);

    const imagesRaw =
      rawRow.images ||
      rawRow.Images ||
      rawRow.image ||
      rawRow.Image ||
      rawRow.photos ||
      "";
    const imagesList = imagesRaw
      ? imagesRaw
          .split(/[,|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const tagsRaw = rawRow.tags || rawRow.Tags || "";
    const tagsList = tagsRaw
      ? tagsRaw
          .split(/[,|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const isExistingInDb = code ? existingProductMap.has(code) : false;
    const isExistingInBatch = code ? batchProductsMap.has(code) : false;
    const isExistingProduct = isExistingInDb || isExistingInBatch;

    const rowErrors = [];

    //code Validation
    if (!code) {
      rowErrors.push("Product code is compulsory");
    } else if (!/^[A-Z0-9]{2,20}$/i.test(code)) {
      rowErrors.push("Product code must be alphanumeric (2 to 20 characters)");
    }

    //size Validation
    if (!size) {
      rowErrors.push("Size is compulsory (must be S, M, or L)");
    } else if (!["S", "M", "L"].includes(sizeUpper)) {
      rowErrors.push(`Size "${size}" is invalid (only S, M, or L allowed)`);
    }

    //colour Validation
    if (!colour) {
      rowErrors.push("Colour is compulsory");
    }

    //new product specific validations
    if (!isExistingProduct) {
      if (!name) {
        rowErrors.push("Product name is compulsory for new products");
      }

      if (!category) {
        rowErrors.push("Category is compulsory for new products");
      } else if (!categoryMap.has(category.toLowerCase())) {
        rowErrors.push(`Category "${category}" does not exist in database`);
      }

      if (priceRaw === undefined || priceRaw === "" || priceRaw === null) {
        rowErrors.push("Price is compulsory for new products");
      } else if (isNaN(Number(priceRaw)) || Number(priceRaw) < 0) {
        rowErrors.push("Price must be a valid non-negative number");
      }
    } else {
      if (category && !categoryMap.has(category.toLowerCase())) {
        rowErrors.push(`Category "${category}" does not exist in database`);
      }
      if (priceRaw !== undefined && priceRaw !== "" && priceRaw !== null) {
        if (isNaN(Number(priceRaw)) || Number(priceRaw) < 0) {
          rowErrors.push("Price must be a valid non-negative number");
        }
      }
    }

    //duplicate Variant Check
    if (isExistingProduct && sizeUpper && colour) {
      const productId = isExistingInDb ? existingProductMap.get(code).id : null;
      const variantKey = productId
        ? `${productId}_${sizeUpper}_${colour.toLowerCase()}`
        : `${code}_${sizeUpper}_${colour.toLowerCase()}`;

      if (
        existingVariantSet.has(variantKey) ||
        batchVariantSet.has(variantKey)
      ) {
        rowErrors.push(
          `Variant with size "${sizeUpper}" and colour "${colour}" already exists for product "${code}"`,
        );
      }
    }

    //image Validation
    const foundImages = [];
    const missingImages = [];

    if (imagesList.length === 0) {
      rowErrors.push("At least 1 image is compulsory");
    } else {
      for (const imgName of imagesList) {
        const cleanName = path.basename(imgName).toLowerCase();
        const zipEntry = zipImageMap.get(cleanName);
        if (zipEntry) {
          foundImages.push({ originalName: imgName, entry: zipEntry });
        } else {
          missingImages.push(imgName);
        }
      }

      if (foundImages.length === 0) {
        rowErrors.push(
          "At least 1 image specified in CSV must be present in the ZIP file, but none were found",
        );
      }
    }

    if (rowErrors.length > 0) {
      invalidRows.push({
        row: rowIndex,
        code: code || "N/A",
        errors: rowErrors,
        error: rowErrors.join("; "),
      });
      continue;
    }

    const rowWarnings = [];
    if (missingImages.length > 0) {
      rowWarnings.push(
        `${missingImages.length} image(s) missing from ZIP: ${missingImages.join(", ")}`,
      );
    }

    const productId = isExistingInDb ? existingProductMap.get(code).id : null;
    const variantKey = productId
      ? `${productId}_${sizeUpper}_${colour.toLowerCase()}`
      : `${code}_${sizeUpper}_${colour.toLowerCase()}`;
    batchVariantSet.add(variantKey);

    if (!isExistingProduct) {
      batchProductsMap.set(code, {
        code,
        name,
        categoryId: categoryMap.get(category.toLowerCase()),
        price: Number(priceRaw),
        description,
        tags: tagsList,
      });
    }

    validRows.push({
      row: rowIndex,
      code,
      name,
      category,
      price: Number(priceRaw),
      description,
      size: sizeUpper,
      colour,
      stock,
      foundImages,
      warnings: rowWarnings,
      isNewProduct: !isExistingProduct,
    });
  }

  let createdProductsCount = 0;
  let createdVariantsCount = 0;
  const BATCH_SIZE = 50;

  if (validRows.length > 0) {
    //process images first and map them to rows
    const rowsWithImages = validRows.map((row) => {
      const imagesJson = [];
      for (const imgObj of row.foundImages) {
        const ext = path.extname(imgObj.originalName) || ".jpeg";
        const uniqueFilename = `${crypto.randomUUID()}${ext.toLowerCase()}`;
        const destPath = path.join(clothesUploadDir, uniqueFilename);

        const imageBuffer = imgObj.entry.getData();
        fs.writeFileSync(destPath, imageBuffer);

        imagesJson.push({ imageUrl: uniqueFilename });
      }
      return { ...row, imagesJson };
    });

    //separate new products and existing products
    const newProductRows = rowsWithImages.filter((r) => r.isNewProduct);
    const existingProductRows = rowsWithImages.filter((r) => !r.isNewProduct);

    //map to store product IDs for new products
    const newProductIdsMap = new Map();

    if (newProductRows.length > 0) {
      for (let i = 0; i < newProductRows.length; i += BATCH_SIZE) {
        const batch = newProductRows.slice(i, i + BATCH_SIZE);
        const productData = [];
        const variantData = [];
        const batchRowMap = new Map(); // Map row to its index in productData

        for (const row of batch) {
          const productInfo = batchProductsMap.get(row.code);
          const details = JSON.stringify({
            tags: productInfo.tags || [],
            isBulkImport: true,
          });

          const rowIndex = productData.length;
          batchRowMap.set(row.code, rowIndex);

          productData.push([
            productInfo.code,
            productInfo.name,
            productInfo.description || null,
            productInfo.categoryId,
            productInfo.price,
            details,
          ]);

          //store variant data with reference to product index
          variantData.push({
            productIndex: rowIndex,
            size: row.size || null,
            colour: row.colour || null,
            stockQuantity: row.stock,
            images: JSON.stringify(row.imagesJson),
          });
        }

        //bulk insert products
        if (productData.length > 0) {
          const productPlaceholders = productData
            .map(() => "(?, ?, ?, ?, ?, ?)")
            .join(", ");

          const [result] = await sequelize.query(
            `INSERT INTO Products (code, name, description, categoryId, price, details) 
             VALUES ${productPlaceholders}`,
            {
              replacements: productData.flat(),
              type: QueryTypes.INSERT,
            },
          );

          // Get the first inserted ID (for MySQL/Sequelize)
          const firstProductId = result;

          // Map each product code to its new ID
          let currentId = firstProductId;
          for (const [code, rowIndex] of batchRowMap) {
            const productId = Number(currentId) + rowIndex;
            newProductIdsMap.set(code, productId);
            createdProductsCount++;
          }

          // Bulk insert variants for this batch
          if (variantData.length > 0) {
            const variantValues = variantData.map((v) => [
              Number(firstProductId) + v.productIndex,
              v.size,
              v.colour,
              v.stockQuantity,
              v.images,
            ]);

            const variantPlaceholders = variantValues
              .map(() => "(?, ?, ?, ?, ?)")
              .join(", ");

            await sequelize.query(
              `INSERT INTO ProductVariants (productId, size, colour, stockQuantity, images) 
               VALUES ${variantPlaceholders}`,
              {
                replacements: variantValues.flat(),
                type: QueryTypes.INSERT,
              },
            );

            createdVariantsCount += variantValues.length;
          }
        }
      }
    }

    if (existingProductRows.length > 0) {
      // Process in batches
      for (let i = 0; i < existingProductRows.length; i += BATCH_SIZE) {
        const batch = existingProductRows.slice(i, i + BATCH_SIZE);
        const variantValues = [];

        for (const row of batch) {
          let targetProductId;

          if (existingProductMap.has(row.code)) {
            targetProductId = existingProductMap.get(row.code).id;
          } else if (newProductIdsMap.has(row.code)) {
            targetProductId = newProductIdsMap.get(row.code);
          } else {
            // Skip if product not found
            continue;
          }

          variantValues.push([
            targetProductId,
            row.size || null,
            row.colour || null,
            row.stock,
            JSON.stringify(row.imagesJson),
          ]);
        }

        if (variantValues.length > 0) {
          const variantPlaceholders = variantValues
            .map(() => "(?, ?, ?, ?, ?)")
            .join(", ");

          await sequelize.query(
            `INSERT INTO ProductVariants (productId, size, colour, stockQuantity, images) 
             VALUES ${variantPlaceholders}`,
            {
              replacements: variantValues.flat(),
              type: QueryTypes.INSERT,
            },
          );

          createdVariantsCount += variantValues.length;
        }
      }
    }
  }

  // Format Output Reports
  const reportIssueRows = [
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
        status: "Success with Warning",
        details: r.warnings.join(" | "),
      })),
  ].sort((a, b) => a.row - b.row);

  const csvHeaders = "Row,Code,Status,Errors / Warnings\n";
  const reportCsvLines = reportIssueRows.map(
    (r) =>
      `${r.row},"${r.code}","${r.status}","${r.details.replace(/"/g, '""')}"`,
  );
  const reportCsv = csvHeaders + reportCsvLines.join("\n");

  const warningCount = validRows.reduce((sum, r) => sum + r.warnings.length, 0);

  return {
    message: "Bulk import processing completed",
    summary: {
      totalRows: records.length,
      successCount: validRows.length,
      failedCount: invalidRows.length,
      warningCount,
      createdProductsCount,
      createdVariantsCount,
    },
    valid: validRows.map((r) => ({
      row: r.row,
      code: r.code,
      status: r.isNewProduct ? "Product & Variant Created" : "Variant Added",
      warnings: r.warnings.length > 0 ? r.warnings.join(" | ") : "None",
    })),
    invalid: invalidRows,
    reportIssues: reportIssueRows,
    reportCsv,
  };
};