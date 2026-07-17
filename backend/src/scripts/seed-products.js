/**
 * Seeds the catalogue: inserts each product in PRODUCTS below along with its
 * variants and their images. Run it with `npm run db:seed` from the backend/
 * folder, against a database that already has its tables (see
 * setup-database.js).
 *
 * Safe to re-run, and it reconciles rather than only inserting:
 *   - a product whose Name is new is inserted with all of its variants;
 *   - a product that already exists keeps its row, and only the variants it is
 *     missing (matched on size + colour) are added — so giving an existing
 *     product new sizes here and re-running actually applies them;
 *   - a Name listed in RETIRED is removed.
 * Everything happens in one transaction — if any row fails, nothing is written.
 *
 * A product has one or more variants, each its own size/colour with its own
 * stock and its own images. Images belong to a variant rather than a product
 * because that is how the schema hangs them (ProductImage.variantId), which is
 * what lets a colourway show its own photo.
 *
 * The images live in the frontend's public/clothes folder, which Vite serves at
 * /clothes/<file>, so the stored URL is a root-relative path rather than an
 * absolute one — that keeps the same rows working across localhost and
 * production. Set IMAGE_BASE_URL if the images move to a CDN or object store.
 *
 * Colours and descriptions were taken from the images themselves, not the
 * filenames: several filenames are misleading (unstitched_suits.jpeg is a
 * stitched kurta set, bandhani.jpeg is a saree, and the two banarsi jaldar
 * "meenakari"/"meenkari" files are different colourways, not duplicates).
 */

// Must run before ../models/index.js, which reads the DB config at import time.
import "dotenv/config";
import { sequelize, Products, ProductVariants, ProductImage } from "../models/index.js";

/**
 * Where the images are served from, without a trailing slash. The default is
 * the frontend's public/clothes folder as Vite exposes it.
 */
const IMAGE_BASE_URL = (process.env.IMAGE_BASE_URL || "/clothes").replace(/\/$/, "");

/**
 * Products that used to be seeded and no longer should be. Listed here rather
 * than just deleted from PRODUCTS so that re-running against a database seeded
 * by an older version of this file converges on the same catalogue instead of
 * leaving orphans behind.
 *
 * The two banarsi jaldar suits were folded into the single two-colourway
 * "Banarsi Jaldar Silk Suit" below — they were the same garment offered in
 * steel blue and lime green, which the schema models as one product with two
 * variants, not as two products.
 *
 * Removal cascades to variants and images. It will fail loudly if an order
 * references the product: OrderItems.ProductId is RESTRICT, and losing an
 * order's history to a reseed would be worse than the error.
 */
const RETIRED = [
  "Steel Blue Banarsi Meenakari Jaldar Suit",
  "Lime Green Banarsi Meenkari Jaldar Suit",
];

/**
 * The catalogue. `price` is in PKR and belongs to the product, not the variant —
 * the schema has no per-variant price, so every colourway and size of a product
 * costs the same. `images` is ordered per variant, the first being the primary
 * one (display_order 0); chk_display_order caps a variant at five.
 */
const PRODUCTS = [
  // --- Unstitched suits ------------------------------------------------------
  {
    name: "Ivory Chanderi 2-Piece Unstitched Suit",
    category: "Unstitched Suits",
    price: 8500.0,
    description:
      "Ivory chanderi-look fabric with tonal white thread embroidery in a scalloped medallion border, paired with a grey-and-ivory patterned dupatta finished in gold and pale-blue chevron zari edging.",
    details: {
      fabric: "Chanderi",
      work: "Tonal thread embroidery",
      includes: ["Shirt", "Dupatta"],
      care: "Dry clean only",
    },
    variants: [
      { size: "Unstitched", colour: "Ivory", stock: 12, images: ["2_piece_suits.jpeg"] },
    ],
  },
  {
    name: "Beige Banarsi Jaldar Unstitched Suit",
    category: "Unstitched Suits",
    price: 15500.0,
    description:
      "Soft beige silk with a subtle tone-on-tone jaldar floral weave across the shirt, matched with plain beige trousers and a draped self-woven dupatta with a fine zari edge.",
    details: {
      fabric: "Banarsi silk",
      work: "Self jaldar weave",
      includes: ["Shirt", "Trouser", "Dupatta"],
      care: "Dry clean only",
    },
    variants: [
      { size: "Unstitched", colour: "Beige", stock: 8, images: ["banarsi_jaldar_suit.jpeg"] },
    ],
  },
  {
    // Replaces the two separate meenakari/meenkari products (see RETIRED). Each
    // colourway keeps its own photograph, so the swatch a customer picks is the
    // garment they are shown.
    //
    // The description names both colourways because it has to cover both: they
    // are genuinely different weaves, and `details.work` says so rather than
    // claiming one treatment for the pair.
    //
    // Price is the lower of the two originals (17,500 rather than 18,900) —
    // Products.Price is per product, so one had to give, and quietly charging
    // more for the steel blue than it listed at is the worse mistake.
    name: "Banarsi Jaldar Silk Suit",
    category: "Unstitched Suits",
    price: 17500.0,
    description:
      "Banarsi silk jaldar suit with matching trousers and dupatta, offered in two colourways: dusty steel blue covered in a trailing jaal of multicoloured meenakari flowers worked in rust, ivory and grey, or bright lime green scattered with tiny dark speckled butis over a faint self jaal.",
    details: {
      fabric: "Banarsi silk",
      work: "Jaldar weave — meenakari jaal in steel blue, self jaal in lime green",
      includes: ["Shirt", "Trouser", "Dupatta"],
      care: "Dry clean only",
    },
    variants: [
      {
        size: "Unstitched",
        colour: "Steel Blue",
        stock: 6,
        images: ["banarsi_meenakari_jaldar_suit.jpeg"],
      },
      {
        size: "Unstitched",
        colour: "Lime Green",
        stock: 6,
        images: ["banarsi_meenkari_jaldar_suit.jpeg"],
      },
    ],
  },
  {
    name: "Lime Yellow Banarsi Self Chundri Suit",
    category: "Unstitched Suits",
    price: 16200.0,
    description:
      "Pale lime-yellow shirt printed with a swirling chundri pattern and dark green teardrop butis, paired with a matching dupatta finished in a deep bottle-green border.",
    details: {
      fabric: "Banarsi silk",
      work: "Self chundri print",
      includes: ["Shirt", "Trouser", "Dupatta"],
      care: "Dry clean only",
    },
    variants: [
      {
        size: "Unstitched",
        colour: "Lime Yellow",
        stock: 7,
        images: ["banarsi_self_chundri_suit.jpeg"],
      },
    ],
  },
  {
    name: "Lilac Floral Cotton 3-Piece Suit",
    category: "Unstitched Suits",
    price: 9800.0,
    description:
      "Lilac cotton shirt with a fine self-texture and rows of small rust-and-pink floral butis over an embroidered hem panel, with matching trousers and a printed lilac dupatta with a gold-edged border.",
    details: {
      sku: "BGP0556MT",
      fabric: "Cotton",
      work: "Printed florals with embroidered hem",
      includes: ["Shirt", "Trouser", "Dupatta"],
      care: "Machine wash cold, gentle cycle",
    },
    variants: [
      { size: "Unstitched", colour: "Lilac", stock: 15, images: ["floral_cotton_bgp0556mt.jpeg"] },
    ],
  },
  {
    name: "Beige Raw Silk Embroidered Kurti",
    category: "Unstitched Suits",
    price: 6900.0,
    description:
      "Beige raw-silk kurti panel worked in a geometric cross-stitch-look neckline and yoke of hot pink, purple and turquoise, with a matching banded border strip.",
    details: {
      fabric: "Raw silk",
      work: "Geometric thread embroidery",
      includes: ["Kurti panel", "Border strip"],
      care: "Dry clean only",
    },
    variants: [
      { size: "Unstitched", colour: "Beige", stock: 10, images: ["kurti.jpeg"] },
    ],
  },

  // --- Stitched suits --------------------------------------------------------
  {
    name: "Coral Palmette Print 3-Piece Suit",
    category: "Stitched Suits",
    price: 12500.0,
    description:
      "Coral-pink kurta printed with large navy palmette motifs and a bold printed hem panel, worn with matching wide palazzos and a printed dupatta trimmed in black fringe and tassel button loops.",
    details: {
      fabric: "Lawn",
      work: "Digital print with tassel trims",
      includes: ["Kurta", "Palazzo", "Dupatta"],
      care: "Machine wash cold, gentle cycle",
    },
    // Stitched, so the size is a real garment size and genuinely varies. All
    // three share the one photograph because they are the same garment cut to
    // different measurements — nothing about the picture changes with size.
    variants: [
      { size: "S", colour: "Coral Pink", stock: 4, images: ["3_piece_suits.jpeg"] },
      { size: "M", colour: "Coral Pink", stock: 9, images: ["3_piece_suits.jpeg"] },
      { size: "L", colour: "Coral Pink", stock: 0, images: ["3_piece_suits.jpeg"] },
    ],
  },
  {
    name: "Royal Blue Banarsi Buti Kurta Set",
    category: "Stitched Suits",
    price: 19500.0,
    description:
      "Royal-blue kurta scattered with small gold and ivory butis and finished with cut-work sleeve hems, paired with a sweeping banarsi dupatta of gold buti rows between woven zari stripes.",
    details: {
      fabric: "Banarsi silk",
      work: "Woven butis with cut-work sleeves",
      includes: ["Kurta", "Dupatta"],
      care: "Dry clean only",
    },
    // S is out of stock, which is what makes the detail page open on M rather
    // than on the first variant it is handed.
    variants: [
      { size: "S", colour: "Royal Blue", stock: 0, images: ["unstitched_suits.jpeg"] },
      { size: "M", colour: "Royal Blue", stock: 5, images: ["unstitched_suits.jpeg"] },
      { size: "L", colour: "Royal Blue", stock: 3, images: ["unstitched_suits.jpeg"] },
    ],
  },

  // --- Dupattas --------------------------------------------------------------
  {
    name: "Navy Bandhani Chiffon Dupatta",
    category: "Dupattas",
    price: 7200.0,
    description:
      "Navy chiffon bandhani dupatta shading through turquoise and mint, dotted in magenta tie-dye, with gold leaf butis, large pink woven paisleys and a wide antique-gold zari border.",
    details: {
      fabric: "Chiffon",
      work: "Bandhani tie-dye with zari border",
      care: "Dry clean only",
    },
    variants: [
      { size: "Free Size", colour: "Navy Blue", stock: 14, images: ["bandhani_dupatta.jpeg"] },
    ],
  },
  {
    name: "Teal Banarsi Buti Dupatta",
    category: "Dupattas",
    price: 8900.0,
    description:
      "Teal banarsi dupatta woven with large gold floral butis and leafy bunches, framed by a broad gold lattice border and a heavy zari pallu.",
    details: {
      fabric: "Banarsi silk",
      work: "Zari buti weave",
      care: "Dry clean only",
    },
    variants: [
      { size: "Free Size", colour: "Teal", stock: 11, images: ["buti_dupatta.jpeg"] },
    ],
  },
  {
    name: "Sage Green Banarsi Zari Jaal Dupatta",
    category: "Dupattas",
    price: 9500.0,
    description:
      "Sage-green banarsi silk dupatta covered in a gold zari floral jaal with tiny green meena leaf accents, edged in a fine woven zari border.",
    details: {
      fabric: "Banarsi silk",
      work: "Zari jaal with meena accents",
      care: "Dry clean only",
    },
    variants: [
      { size: "Free Size", colour: "Sage Green", stock: 9, images: ["dupatta.jpeg"] },
    ],
  },
  {
    name: "Ivory Kashmiri Embroidered Dupatta",
    category: "Dupattas",
    price: 10500.0,
    description:
      "Ivory tissue-silk dupatta with a gold Kashmiri crewel border of scrolling florals and paisleys running the full length and across the pallu, left plain through the centre.",
    details: {
      fabric: "Tissue silk",
      work: "Kashmiri crewel embroidery",
      care: "Dry clean only",
    },
    variants: [
      { size: "Free Size", colour: "Ivory", stock: 8, images: ["embroidered_dupatta.jpeg"] },
    ],
  },
  {
    name: "Sunset Orange Jaal Dupatta",
    category: "Dupattas",
    price: 8200.0,
    description:
      "Multi-tone orange, mustard and red shaded silk dupatta scattered with small gold leaf butis, finished with a scalloped green-and-gold woven border and a wide zari pallu.",
    details: {
      fabric: "Silk",
      work: "Shaded weave with zari butis",
      care: "Dry clean only",
    },
    variants: [
      { size: "Free Size", colour: "Orange", stock: 10, images: ["jaal_dupatta.jpeg"] },
    ],
  },

  // --- Sarees ----------------------------------------------------------------
  {
    name: "Royal Blue Ombre Bandhani Saree",
    category: "Sarees",
    price: 22500.0,
    description:
      "Royal-blue-to-turquoise ombre satin bandhani saree flecked with gold dot clusters, with a richly woven floral pallu and matching bandeau blouse piece.",
    details: {
      fabric: "Satin silk",
      work: "Bandhani with woven pallu",
      includes: ["Saree", "Blouse piece"],
      care: "Dry clean only",
    },
    variants: [
      { size: "Free Size", colour: "Royal Blue", stock: 4, images: ["bandhani.jpeg"] },
    ],
  },
  {
    name: "Ivory Embroidered Chiffon Saree",
    category: "Sarees",
    price: 24500.0,
    description:
      "Ivory chiffon saree scattered with small gold butis, with gold and silver floral embroidery across the pallu and a silver-tissue border edging the drape.",
    details: {
      fabric: "Chiffon",
      work: "Gold and silver floral embroidery",
      includes: ["Saree", "Blouse piece"],
      care: "Dry clean only",
    },
    variants: [
      { size: "Free Size", colour: "Ivory", stock: 5, images: ["embroidered_saree.jpeg"] },
    ],
  },
  {
    name: "Red Banarsi Silk Saree",
    category: "Sarees",
    price: 28500.0,
    description:
      "Bright red banarsi silk saree woven with gold sunburst butis and a floral zari pallu, worn with a matching red-and-gold brocade blouse.",
    details: {
      fabric: "Banarsi silk",
      work: "Zari buti weave with floral pallu",
      includes: ["Saree", "Blouse piece"],
      care: "Dry clean only",
    },
    variants: [
      { size: "Free Size", colour: "Red", stock: 6, images: ["saree.jpeg"] },
    ],
  },
  {
    name: "Maroon Woven Zari Saree",
    category: "Sarees",
    price: 21500.0,
    description:
      "Deep maroon chiffon saree woven with gold floral butis and a broad antique-gold zari border and pallu, worn with an ivory embroidered blouse.",
    details: {
      fabric: "Chiffon",
      work: "Antique zari weave",
      includes: ["Saree", "Blouse piece"],
      care: "Dry clean only",
    },
    variants: [
      { size: "Free Size", colour: "Maroon", stock: 7, images: ["woven.jpeg"] },
    ],
  },

  // --- Fabric ----------------------------------------------------------------
  {
    name: "Ivory Buti Silk Fabric",
    category: "Fabric",
    price: 4500.0,
    description:
      "Ivory silk woven with an all-over buti of deep-red and bottle-green paisleys on fine gold vines, finished along the edge with a narrow gold-and-red zari selvedge.",
    details: {
      fabric: "Silk",
      work: "Woven paisley butis",
      width: "44 inches",
      care: "Dry clean only",
    },
    variants: [
      { size: "Per Metre", colour: "Ivory", stock: 40, images: ["buti.jpeg"] },
    ],
  },
  {
    name: "Teal Zari Border Cut Piece",
    category: "Fabric",
    price: 5200.0,
    description:
      "Teal silk with an ornate magenta and antique-gold zari border of paisleys and florals, set against a dense gold lattice-weave pallu.",
    details: {
      fabric: "Silk",
      work: "Zari border with lattice pallu",
      width: "44 inches",
      care: "Dry clean only",
    },
    variants: [
      { size: "Per Metre", colour: "Teal", stock: 25, images: ["cut_piece.jpeg"] },
    ],
  },
  {
    name: "Ivory Zardozi Embroidered Fabric",
    category: "Fabric",
    price: 11500.0,
    description:
      "Ivory silk densely embroidered with swirling gold zardozi vines, silver-centred blossoms and fanned floral sprays, closed by a gold-and-silver diamond-lattice border.",
    details: {
      fabric: "Silk",
      work: "Zardozi embroidery",
      width: "44 inches",
      care: "Dry clean only",
    },
    variants: [
      { size: "Per Metre", colour: "Ivory", stock: 18, images: ["embroidered.jpeg"] },
    ],
  },
  {
    name: "Turquoise Tissue Jaal Fabric",
    category: "Fabric",
    price: 6800.0,
    description:
      "Shimmering turquoise tissue woven with a gold zari jaal of trailing vines studded with small red and indigo flowers, finished with a gold woven selvedge.",
    details: {
      fabric: "Tissue",
      work: "Zari jaal weave",
      width: "44 inches",
      care: "Dry clean only",
    },
    variants: [
      { size: "Per Metre", colour: "Turquoise", stock: 22, images: ["jaal.jpeg"] },
    ],
  },
  {
    name: "Gold Brocade Loose Fabric",
    category: "Fabric",
    price: 7500.0,
    description:
      "Gold-toned brocade woven with large paisley and rosette motifs in rust and antique gold, sold by the metre off the bolt.",
    details: {
      fabric: "Brocade",
      work: "Woven paisley and rosette motifs",
      width: "44 inches",
      care: "Dry clean only",
    },
    variants: [
      { size: "Per Metre", colour: "Gold", stock: 30, images: ["loose_fabric.jpeg"] },
    ],
  },
  {
    name: "Ivory Mukesh Organza Fabric",
    category: "Fabric",
    price: 5900.0,
    description:
      "Sheer ivory organza studded all over with hand-applied gold and silver mukesh discs that catch the light.",
    details: {
      fabric: "Organza",
      work: "Hand-applied mukesh",
      width: "44 inches",
      care: "Dry clean only",
    },
    variants: [
      { size: "Per Metre", colour: "Ivory", stock: 26, images: ["mukesh.jpeg"] },
    ],
  },
  {
    name: "Ivory Plain Silk Fabric",
    category: "Fabric",
    price: 3200.0,
    description:
      "Undyed ivory silk with a smooth lustrous face and a matte reverse, with no pattern or embellishment.",
    details: {
      fabric: "Silk",
      work: "Plain",
      width: "44 inches",
      care: "Dry clean only",
    },
    variants: [
      { size: "Per Metre", colour: "Ivory", stock: 50, images: ["plain.jpeg"] },
    ],
  },
];

/** Creates one variant and its images under an existing product. */
async function insertVariant(productId, variant, transaction) {
  const row = await ProductVariants.create(
    {
      ProductId: productId,
      size: variant.size,
      colour: variant.colour,
      StockQuantity: variant.stock,
    },
    { transaction }
  );

  await ProductImage.bulkCreate(
    variant.images.map((file, index) => ({
      variantId: row.Id,
      Image_url: `${IMAGE_BASE_URL}/${file}`,
      display_order: index,
    })),
    { transaction }
  );

  return row;
}

/**
 * Brings one product in line with its PRODUCTS entry: creates the row if it is
 * new, then adds any variant it does not already have.
 *
 * A variant is identified by its size + colour, which is what the catalogue
 * treats as one buyable thing. Existing variants are left completely alone —
 * their StockQuantity is live data that the seed has no business overwriting
 * with the number that happened to be typed here.
 *
 * Returns what it did so the caller can report it.
 */
async function upsertProduct(entry, transaction) {
  let product = await Products.findOne({ where: { Name: entry.name }, transaction });
  const created = !product;

  if (!product) {
    product = await Products.create(
      {
        Name: entry.name,
        Description: entry.description,
        Category: entry.category,
        Price: entry.price,
        count: 0, // set from the variants' actual stock below
        details: entry.details,
      },
      { transaction }
    );
  }

  let addedVariants = 0;
  for (const variant of entry.variants) {
    const existing = await ProductVariants.findOne({
      where: { ProductId: product.Id, size: variant.size, colour: variant.colour },
      transaction,
    });
    if (existing) continue;

    await insertVariant(product.Id, variant, transaction);
    addedVariants += 1;
  }

  // Products.count mirrors the stock held across the product's variants, so
  // recompute it from what is actually in the table rather than from `entry` —
  // the two differ as soon as a variant's stock has moved since it was seeded.
  if (created || addedVariants > 0) {
    const total = await ProductVariants.sum("StockQuantity", {
      where: { ProductId: product.Id },
      transaction,
    });
    await product.update({ count: total ?? 0 }, { transaction });
  }

  return { product, created, addedVariants };
}

async function seedProducts() {
  // chk_display_order rejects anything above 4, so catch an over-long images
  // array here with a clear message rather than a constraint error mid-insert.
  const overLimit = PRODUCTS.flatMap((entry) =>
    entry.variants
      .filter((variant) => variant.images.length > 5)
      .map((variant) => `${entry.name} (${variant.colour} / ${variant.size})`)
  );
  if (overLimit.length > 0) {
    console.error(
      `These variants have more than 5 images, which display_order does not allow: ${overLimit.join(
        ", "
      )}`
    );
    process.exit(1);
  }

  // A product listed in both PRODUCTS and RETIRED would be deleted and then
  // reinserted on every run, which is never what anyone means.
  const contradictory = PRODUCTS.filter((entry) => RETIRED.includes(entry.name));
  if (contradictory.length > 0) {
    console.error(
      `These products are in both PRODUCTS and RETIRED: ${contradictory
        .map((entry) => entry.name)
        .join(", ")}`
    );
    process.exit(1);
  }

  try {
    console.log("Connecting to database...");
    await sequelize.authenticate();
    console.log("Database connection established.");
  } catch (error) {
    console.error("Unable to connect to the database:", error.message);
    process.exit(1);
  }

  // Opened after the connection check so an unreachable database reports the
  // error above rather than failing here with nothing to roll back.
  const transaction = await sequelize.transaction();

  try {
    let inserted = 0;
    let retired = 0;
    let variantsAdded = 0;
    let unchanged = 0;

    // Retire first: a product being removed frees its name, so a replacement in
    // PRODUCTS could reuse it in the same run.
    for (const name of RETIRED) {
      const existing = await Products.findOne({ where: { Name: name }, transaction });
      if (!existing) continue;

      await existing.destroy({ transaction });
      console.log(`  retire  ${name} (was Id ${existing.Id})`);
      retired += 1;
    }

    for (const entry of PRODUCTS) {
      const { product, created, addedVariants } = await upsertProduct(entry, transaction);

      if (created) {
        console.log(
          `  insert  ${entry.name} (Id ${product.Id}, ${addedVariants} variant(s))`
        );
        inserted += 1;
      } else if (addedVariants > 0) {
        console.log(`  variant ${entry.name} (Id ${product.Id}, +${addedVariants})`);
      } else {
        unchanged += 1;
      }
      variantsAdded += addedVariants;
    }

    await transaction.commit();
    console.log(
      `\nDone. Inserted ${inserted} product(s), retired ${retired}, ` +
      `added ${variantsAdded} variant(s), left ${unchanged} product(s) unchanged.`
    );
    process.exit(0);
  } catch (error) {
    await transaction.rollback();
    console.error("Error seeding products (nothing was written):", error.message);
    console.error(error);
    process.exit(1);
  }
}

seedProducts();
