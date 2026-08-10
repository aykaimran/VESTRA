/**
 * milvusSeed.js
 *
 * Reads product + variant data from MySQL, generates 384-dim embeddings
 * using Xenova/all-MiniLM-L6-v2 via Transformers.js, and upserts them
 * into a Milvus collection called "products".
 *
 * Run:
 *   node src/scripts/milvusSeed.js
 */

import mysql from "mysql2/promise";
import { MilvusClient, DataType } from "@zilliz/milvus2-sdk-node";
import { pipeline } from "@huggingface/transformers";
const {
  address: MILVUS_ADDRESS,
  database: MILVUS_DATABASE,
  collectionName: COLLECTION_NAME,
  embeddingModel: MODEL_NAME,
  embeddingDim: EMBEDDING_DIM,
  batchSize: BATCH_SIZE,
  embeddingBatchSize: EMBEDDING_BATCH_SIZE,
  indexType: INDEX_TYPE,
  metricType: METRIC_TYPE,
  indexParams: INDEX_PARAMS,
} = config.milvus;

async function createDbConnection() {
  return await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    database: config.db.name,
    user: config.db.user,
    password: config.db.password,
  });
}

async function fetchAllProducts(db) {
  const [rows] = await db.query(`
    SELECT
      p.id           AS productId,
      p.name         AS productName,
      p.description  AS productDescription,
      p.price        AS productPrice,
      p.details      AS productDetails,
      c.name         AS categoryName,
      c.description  AS categoryDescription,
      pv.id          AS variantId,
      pv.size        AS variantSize,
      pv.colour      AS variantColour
    FROM Products p
    JOIN Categories c ON c.id = p.categoryId
    JOIN ProductVariants pv ON pv.productId = p.id
    ORDER BY p.id, pv.id
  `);
  return rows;
}

function buildSearchText(row) {
  const parts = [
    row.productName,
    row.productDescription,
    row.categoryName,
    row.categoryDescription,
    row.productPrice != null ? `Price: ${row.productPrice}` : null,
    row.variantSize ? `Size: ${row.variantSize}` : null,
    row.variantColour ? `Colour: ${row.variantColour}` : null,
  ];

  if (row.productDetails?.tags?.length) {
    parts.push(row.productDetails.tags.join(" "));
  }

  return parts.filter(Boolean).join(" ");
}

async function loadEmbeddingModel() {
  console.log(`Loading embedding model: ${MODEL_NAME}...`);
  console.log(
    "First run will download the model (~90 MB) from Hugging Face.\n",
  );
  const extractor = await pipeline("feature-extraction", MODEL_NAME);
  console.log("Model loaded.\n");
  return extractor;
}

async function generateEmbeddingsBatch(extractor, texts) {
  const output = await extractor(texts, {
    pooling: "mean",
    normalize: true,
  });
  // outputwith shape [batch_size, embedding_dim]
  return output.tolist().map((embedding) => Array.from(embedding));
}

async function generateEmbedding(extractor, text) {
  const output = await extractor(text, { pooling: "mean", normalize: true });
  return Array.from(output.tolist()[0]);
}

async function connectMilvus() {
  const client = new MilvusClient({
    address: MILVUS_ADDRESS,
    database: MILVUS_DATABASE,
  });
  console.log(`Connected to Milvus at ${MILVUS_ADDRESS}`);
  return client;
}

async function ensureCollection(client) {
  const exists = await client.hasCollection({
    collection_name: COLLECTION_NAME,
  });

  if (exists.value) {
    console.log(`Collection "${COLLECTION_NAME}" exists. Dropping it...`);
    await client.dropCollection({
      collection_name: COLLECTION_NAME,
    });
    console.log(`Collection "${COLLECTION_NAME}" dropped.`);
  }

  console.log(`Creating collection "${COLLECTION_NAME}"...`);
  await client.createCollection({
    collection_name: COLLECTION_NAME,
    fields: [
      {
        name: "id",
        data_type: DataType.Int64,
        is_primary_key: true,
        autoID: true,
      },
      {
        name: "embeddings",
        data_type: DataType.FloatVector,
        dim: EMBEDDING_DIM,
      },
      {
        name: "productId",
        data_type: DataType.Int32,
      },
      {
        name: "productVariantId",
        data_type: DataType.Int32,
      },
    ],
  });

  await client.createIndex({
    collection_name: COLLECTION_NAME,
    field_name: "embeddings",
    index_type: INDEX_TYPE,
    metric_type: METRIC_TYPE,
    params: INDEX_PARAMS,
  });

  console.log(
    `Collection "${COLLECTION_NAME}" created with ${INDEX_TYPE} index.`,
  );
}

async function flushCollection(client) {
  console.log("Flushing collection to disk...");
  await client.flush({
    collection_names: [COLLECTION_NAME],
  });
  console.log("Collection flushed successfully");
}

async function batchInsert(client, records) {
  for (let i = 0; i < records.length; i += BATCH_SIZE) {
    const batch = records.slice(i, i + BATCH_SIZE);

    await client.insert({
      collection_name: COLLECTION_NAME,
      data: batch.map((r) => ({
        embeddings: r.embeddings,
        productId: r.productId,
        productVariantId: r.productVariantId,
      })),
    });

    console.log(
      `  ✔ Inserted batch ${Math.floor(i / BATCH_SIZE) + 1} ` +
        `(rows ${i + 1}–${Math.min(i + BATCH_SIZE, records.length)} of ${records.length})`,
    );
  }
}

async function buildRecords(extractor, rows) {
  const records = [];
  const texts = [];
  const rowData = [];

  console.log(`Building texts for ${rows.length} rows...`);
  for (const row of rows) {
    const text = buildSearchText(row);
    texts.push(text);
    rowData.push({
      productId: row.productId,
      variantId: row.variantId,
    });
  }

  console.log(`Generating embeddings in batches of ${EMBEDDING_BATCH_SIZE}...`);
  let totalEmbeddings = 0;

  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
    const batchTexts = texts.slice(i, i + EMBEDDING_BATCH_SIZE);
    const batchEmbeddings = await generateEmbeddingsBatch(
      extractor,
      batchTexts,
    );

    for (let j = 0; j < batchEmbeddings.length; j++) {
      const idx = i + j;
      records.push({
        embeddings: batchEmbeddings[j],
        productId: rowData[idx].productId,
        productVariantId: rowData[idx].variantId,
      });
    }

    totalEmbeddings += batchEmbeddings.length;
    console.log(
      `  Generated ${totalEmbeddings}/${texts.length} embeddings ` +
        `(batch ${Math.floor(i / EMBEDDING_BATCH_SIZE) + 1})`,
    );
  }

  return records;
}

async function indexAllProducts() {
  console.log("  Milvus Seed - ALL products");

  let db = null;

  try {
    db = await createDbConnection();
    console.log("Connected to MySQL database.\n");

    const client = await connectMilvus();
    console.log("Connected to Milvus.\n");

    await ensureCollection(client);
    console.log(`Collection "${COLLECTION_NAME}" is ready.\n`);

    console.log("Reading products from MySQL...");
    const rows = await fetchAllProducts(db);
    console.log(`   Found ${rows.length} product-variant rows.\n`);

    const extractor = await loadEmbeddingModel();

    console.log("Generating embeddings in batches...");
    const records = await buildRecords(extractor, rows);
    console.log(`Generated ${records.length} embeddings.\n`);

    console.log("Inserting into Milvus...");
    await batchInsert(client, records);
    await flushCollection(client);

    console.log(
      `\nDone! ${records.length} vectors indexed into "${COLLECTION_NAME}".`,
    );
  } catch (error) {
    console.error("Error during full indexing:", error.message);
    console.error(error.stack);
    throw error;
  } finally {
    if (db) {
      await db.end();
      console.log("MySQL connection closed");
    }
  }
}

indexAllProducts().catch(() => {
  console.error("Error during full indexing:");
  process.exit(1);
});
