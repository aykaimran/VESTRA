/**
 *
 * Run with `npm run db:seed:images` from the backend/ folder. Safe to re-run:
 * a variant that already has 2 or more images is left alone, so a second run
 * reports everything as unchanged rather than piling on more photographs.
 */

import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  sequelize,
  Products,
  ProductVariants,
  ProductImage,
} from "../models/index.js";
import config from "../config/config.js";

const IMAGE_BASE_URL = config.seed.imageBaseUrl;
const UPLOADS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../uploads/clothes",
);

const MIN_IMAGES = 2;
const MAX_IMAGES = 4;
const DISPLAY_ORDER_LIMIT = 5;

function readImagePool() {
  const files = readdirSync(UPLOADS_DIR)
    .filter((file) => /\.(jpe?g|png|webp|avif)$/i.test(file))
    .sort(); // sorted so a re-run on a fresh database picks the same photographs

  return files.map((file) => `${IMAGE_BASE_URL}/${file}`);
}

function targetCount(variantId) {
  return MIN_IMAGES + (variantId % (MAX_IMAGES - MIN_IMAGES + 1));
}

function pickImages(count, offset, exclude, categoryPool, fullPool) {
  const chosen = [];
  const taken = new Set(exclude);

  for (const pool of [categoryPool, fullPool]) {
    if (pool.length === 0) continue;

    for (let step = 0; step < pool.length && chosen.length < count; step += 1) {
      const url = pool[(offset + step) % pool.length];
      if (taken.has(url)) continue;

      taken.add(url);
      chosen.push(url);
    }
  }

  return chosen;
}

async function seedProductImages() {
  let pool;
  try {
    pool = readImagePool();
  } catch (error) {
    console.error(`Cannot read images from ${UPLOADS_DIR}:`, error.message);
    process.exit(1);
  }

  if (pool.length < MAX_IMAGES) {
    console.error(
      `Only ${pool.length} image(s) in ${UPLOADS_DIR} — need at least ${MAX_IMAGES} to build galleries.`,
    );
    process.exit(1);
  }

  try {
    console.log("Connecting to database...");
    await sequelize.authenticate();
    console.log(
      `Database connection established. ${pool.length} image(s) available.`,
    );
  } catch (error) {
    console.error("Unable to connect to the database:", error.message);
    process.exit(1);
  }

  const transaction = await sequelize.transaction();

  try {
    const variants = await ProductVariants.findAll({
      include: [
        { model: Products, attributes: ["Id", "Name", "CategoryId"] },
        { model: ProductImage },
      ],
      order: [["Id", "ASC"]],
      transaction,
    });

    if (variants.length === 0) {
      await transaction.rollback();
      console.log("No variants found — run `npm run db:seed` first.");
      process.exit(0);
    }
    const byCategory = new Map();
    for (const variant of variants) {
      const category = variant.Product?.CategoryId ?? 0;
      const urls = byCategory.get(category) ?? new Set();
      for (const image of variant.ProductImages) urls.add(image.Image_url);
      byCategory.set(category, urls);
    }

    let toppedUp = 0;
    let imagesAdded = 0;
    let unchanged = 0;

    for (const [index, variant] of variants.entries()) {
      const existing = variant.ProductImages ?? [];
      const target = Math.min(
        targetCount(variant.Id),
        DISPLAY_ORDER_LIMIT,
        pool.length,
      );

      if (existing.length >= MIN_IMAGES || existing.length >= target) {
        unchanged += 1;
        continue;
      }

      const category = variant.Product?.CategoryId ?? 0;
      const categoryPool = [...(byCategory.get(category) ?? [])];
      const currentUrls = existing.map((image) => image.Image_url);

      const additions = pickImages(
        target - existing.length,
        index, // walk the starting point so galleries differ variant to variant
        currentUrls,
        categoryPool,
        pool,
      );

      if (additions.length === 0) {
        unchanged += 1;
        continue;
      }
      const nextOrder =
        existing.reduce(
          (max, image) => Math.max(max, image.display_order),
          -1,
        ) + 1;

      await ProductImage.bulkCreate(
        additions.map((url, offset) => ({
          variantId: variant.Id,
          Image_url: url,
          display_order: nextOrder + offset,
        })),
        { transaction },
      );

      console.log(
        `  +${additions.length}  ${variant.Product?.Name ?? "?"} ` +
          `(${variant.colour} / ${variant.size}) → ${existing.length + additions.length} image(s)`,
      );
      toppedUp += 1;
      imagesAdded += additions.length;
    }

    await transaction.commit();
    console.log(
      `\nDone. Added ${imagesAdded} image(s) across ${toppedUp} variant(s), ` +
        `left ${unchanged} variant(s) unchanged.`,
    );
    process.exit(0);
  } catch (error) {
    await transaction.rollback();
    console.error(
      "Error seeding product images (nothing was written):",
      error.message,
    );
    console.error(error);
    process.exit(1);
  }
}

seedProductImages();
