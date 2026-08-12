/**
 * Reads product + variant data from MySQL, generates 384-dim embeddings
 * using Xenova/all-MiniLM-L6-v2 via Transformers.js, and inserts them
 * into a Milvus collection called "products".
 *
 * Run:
 * node src/scripts/milvusSeed.js
 *
 * Install dependencies:
 * npm install @zilliz/milvus2-sdk-node @huggingface/transformers
 */

import mysql from "mysql2/promise";
import { MilvusClient, DataType } from "@zilliz/milvus2-sdk-node";
import { pipeline } from "@huggingface/transformers";
import config from "../config/config.js";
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

      pv.id          AS productVariantId,
      pv.size        AS variantSize,
      pv.colour      AS variantColour

    FROM Products p

    JOIN Categories c
      ON c.id = p.categoryId

    JOIN ProductVariants pv
      ON pv.productId = p.id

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

    row.productPrice != null ? `Price: PKR ${row.productPrice}` : null,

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

  const embeddingModel = await pipeline("feature-extraction", MODEL_NAME);
  console.log("Model loaded.\n");

  return embeddingModel;
}

async function generateEmbeddingsBatch(embeddingModel, texts) {
  const output = await embeddingModel(texts, {
    pooling: "mean",
    normalize: true,
  });
  return output.tolist().map((embedding) => Array.from(embedding));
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
    console.log(`Collection "${COLLECTION_NAME}" already exists.`);

    return;
  }

  console.log(`Creating collection "${COLLECTION_NAME}"...`);

  await client.createCollection({
    collection_name: COLLECTION_NAME,

    fields: [
      {
        name: "productVariantId",
        data_type: DataType.Int64,
        is_primary_key: true,
        autoID: false,
      },
      {
        name: "embeddings",
        data_type: DataType.FloatVector,
        dim: EMBEDDING_DIM,
      },
      {
        name: "productId",
        data_type: DataType.Int64,
      },
      {
        name: "originalText",
        data_type: DataType.VarChar,
        max_length: 4096,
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

  console.log(`Collection "${COLLECTION_NAME}" created with COSINE index.`);
}

async function ensurePartition(client, productId) {
  const partitionName = `product_${productId}`;

  const result = await client.listPartitions({
    collection_name: COLLECTION_NAME,
  });

  const partitions = result.partition_names || [];

  if (!partitions.includes(partitionName)) {
    console.log(`Creating partition "${partitionName}"...`);

    await client.createPartition({
      collection_name: COLLECTION_NAME,
      partition_name: partitionName,
    });
  }

  return partitionName;
}
async function insertIntoPartition(client, partitionName, records) {
  for (let i = 0; i < records.length; i += BATCH_SIZE) {
    const batch = records.slice(i, i + BATCH_SIZE);

    await client.insert({
      collection_name: COLLECTION_NAME,
      partition_name: partitionName,

      data: batch.map((record) => ({
        productVariantId: record.productVariantId,
        embeddings: record.embeddings,
        productId: record.productId,
        originalText: record.originalText,
      })),
    });

    console.log(
      `    Inserted batch ${Math.floor(i / BATCH_SIZE) + 1} ` +
        `(${i + 1}–${Math.min(
          i + BATCH_SIZE,
          records.length,
        )} of ${records.length})`,
    );
  }
}

async function flushCollection(client) {
  console.log("Flushing collection...");

  await client.flush({
    collection_names: [COLLECTION_NAME],
  });

  console.log("Collection flushed successfully.");
}

async function loadCollection(client) {
  console.log("Loading collection...");

  await client.loadCollection({
    collection_name: COLLECTION_NAME,
  });

  console.log("Collection loaded successfully.");
}

async function buildRecords(embeddingModel, rows) {
  const productRecords = [];

  const texts = [];
  const variantData = [];

  console.log(`Building texts for ${rows.length} rows...`);

  for (const row of rows) {
    const text = buildSearchText(row);

    texts.push(text);
    variantData.push({
      productVariantId: row.productVariantId,

      productId: row.productId,

      originalText: text,
    });
  }

  console.log(`Generating embeddings in batches of ${EMBEDDING_BATCH_SIZE}...`);

  let totalEmbeddings = 0;

  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
    const batchTexts = texts.slice(i, i + EMBEDDING_BATCH_SIZE);

    const batchEmbeddings = await generateEmbeddingsBatch(
      embeddingModel,
      batchTexts,
    );

    for (let j = 0; j < batchEmbeddings.length; j++) {
      const idx = i + j;

      productRecords.push({
        productVariantId: variantData[idx].productVariantId,
        productId: variantData[idx].productId,
        originalText: variantData[idx].originalText,
        embeddings: batchEmbeddings[j],
      });
    }

    totalEmbeddings += batchEmbeddings.length;

    console.log(
      `  Generated ${totalEmbeddings}/${texts.length} embeddings ` +
        `(batch ${Math.floor(i / EMBEDDING_BATCH_SIZE) + 1})`,
    );
  }

  return productRecords;
}

async function indexAllProducts() {
  console.log("Milvus Seed - ALL products");
  let db = null;

  try {
    console.log("Connecting to MySQL...");

    db = await createDbConnection();

    console.log("Connected to MySQL database.\n");

    console.log("Connecting to Milvus...");

    const client = await connectMilvus();

    console.log("Connected to Milvus.\n");
    console.log(`Checking collection "${COLLECTION_NAME}"...`);

    await ensureCollection(client);

    console.log(`Collection "${COLLECTION_NAME}" is ready.\n`);
    console.log("Reading products from MySQL...");

    const rows = await fetchAllProducts(db);

    console.log(`Found ${rows.length} product-variant rows.\n`);

    if (rows.length === 0) {
      console.log("No products found. Exiting.");

      return;
    }
    const embeddingModel = await loadEmbeddingModel();

    console.log("Generating embeddings...");

    const records = await buildRecords(embeddingModel, rows);

    console.log(`Generated ${records.length} embeddings.\n`);

    console.log("Sample generated record:");

    const recordsByProduct = new Map();

    for (const record of records) {
      if (!recordsByProduct.has(record.productId)) {
        recordsByProduct.set(record.productId, []);
      }

      recordsByProduct.get(record.productId).push(record);
    }

    console.log(`\nFound ${recordsByProduct.size} products to index.\n`);

    for (const [productId, productRecords] of recordsByProduct) {
      console.log(
        `Indexing product ${productId} ` +
          `(${productRecords.length} variants)...`,
      );

      const partitionName = await ensurePartition(client, productId);

      console.log(`  Partition: ${partitionName}`);

      await insertIntoPartition(client, partitionName, productRecords);
    }
    await flushCollection(client);
    await loadCollection(client);
    console.log(
      `Done! ${records.length} vectors indexed into "${COLLECTION_NAME}".`,
    );
  } catch (error) {
    console.error("Error during full indexing:", error.message);
    console.error(error.stack);

    throw error;
  } finally {
    if (db) {
      await db.end();

      console.log("MySQL connection closed.");
    }
  }
}

indexAllProducts().catch(() => {
  console.error("Milvus indexing failed.");

  process.exit(1);
});
