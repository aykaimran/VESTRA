/**
 * Knowledge Service - Handles embedding generation and Milvus operations
 * for product knowledge base
 */

import { pipeline } from "@huggingface/transformers";
import { MilvusClient } from "@zilliz/milvus2-sdk-node";
import config from "../config/config.js";
import { AI_SEARCH_TOP_K, STOP_WORDS } from "../constants/index.js";

let milvusClient = null;
let embeddingModel = null;
let isInitialized = false;

async function initialize() {
  try {
    milvusClient = new MilvusClient({
      address: config.milvus.address,
      database: config.milvus.database,
    });
    console.log("connected to Milvus");
    await milvusClient.loadCollection({
      collection_name: config.milvus.collectionName,
    });
    console.log("Collection loaded into memory");

    console.log(" Loading embedding model...");
    embeddingModel = await pipeline(
      "feature-extraction",
      config.milvus.embeddingModel,
    );
    console.log("Model loaded");

    isInitialized = true;
  } catch (error) {
    console.error("KnowledgeService initialization failed:", error);
    throw error;
  }
}

function buildSearchText(product, variant) {
  const parts = [
    product.name,
    product.description,
    product.category,
    product.price != null ? `Price: ${product.price}` : null,
    variant?.size ? `Size: ${variant.size}` : null,
    variant?.colour ? `Colour: ${variant.colour}` : null,
  ];

  if (product.details?.tags?.length) {
    parts.push(product.details.tags.join(" "));
  }

  return parts.filter(Boolean).join(" ");
}

async function generateEmbeddingsBatch(texts) {
  const output = await embeddingModel(texts, {
    pooling: "mean",
    normalize: true,
  });
  return output.tolist().map((embedding) => Array.from(embedding));
}

async function ensurePartition(productId) {
  const partitionName = `product_${productId}`;

  const hasPartition = await milvusClient.hasPartition({
    collection_name: config.milvus.collectionName,
    partition_name: partitionName,
  });

  if (!hasPartition.value) {
    console.log(
      `Creating partition "${partitionName}" for product ${productId}...`,
    );
    await milvusClient.createPartition({
      collection_name: config.milvus.collectionName,
      partition_name: partitionName,
    });
    console.log(`Partition "${partitionName}" created`);
  }

  return partitionName;
}

async function dropPartition(partitionName) {
  const hasPartition = await milvusClient.hasPartition({
    collection_name: config.milvus.collectionName,
    partition_name: partitionName,
  });

  if (hasPartition.value) {
    await milvusClient.dropPartition({
      collection_name: config.milvus.collectionName,
      partition_name: partitionName,
    });
  }
}

async function insertVariants(product, partitionName) {
  const texts = [];
  const variantIds = [];

  for (const variant of product.variants) {
    texts.push(buildSearchText(product, variant));
    variantIds.push(variant.id);
  }

  if (texts.length === 0) {
    console.warn(`No variants for product ${product.id}`);
    return;
  }

  const embeddings = await generateEmbeddingsBatch(texts);

  const records = variantIds.map((variantId, index) => ({
    productVariantId: variantId,
    embeddings: embeddings[index],
    originalText: texts[index],
    productId: product.id,
  }));

  await milvusClient.insert({
    collection_name: config.milvus.collectionName,
    partition_name: partitionName,
    data: records,
  });

  await milvusClient.flush({
    collection_names: [config.milvus.collectionName],
  });
}

export async function createProduct(product) {
  if (!isInitialized) await initialize();

  console.log(`Indexing product ${product.id}: ${product.name}`);
  const partitionName = await ensurePartition(product.id);
  await insertVariants(product, partitionName);
}

export async function updateProduct(product) {
  if (!isInitialized) await initialize();

  console.log(`Re-indexing product ${product.id}: ${product.name}`);
  const partitionName = `product_${product.id}`;

  await dropPartition(partitionName);
  await milvusClient.createPartition({
    collection_name: config.milvus.collectionName,
    partition_name: partitionName,
  });

  await insertVariants(product, partitionName);
}

function removeStopWords(text) {
  return text
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 0 && !STOP_WORDS.has(word))
    .join(" ");
}

export async function searchProducts(query) {
  if (!isInitialized) await initialize();

  const cleaned = removeStopWords(query);
  const searchText = cleaned.length > 0 ? cleaned : query.trim();

  const [embedding] = await generateEmbeddingsBatch([searchText]);

  const result = await milvusClient.search({
    collection_name: config.milvus.collectionName,
    anns_field: "embeddings", //Approximate Nearest Neighbor Search field
    data: [embedding],
    limit: AI_SEARCH_TOP_K * 3,
    output_fields: ["productId"],
  });

  const hits = result?.results ?? [];

  const seen = new Set();
  const productIds = [];
  for (const hit of hits) {
    const pid = hit.productId;
    if (pid != null && !seen.has(pid)) {
      seen.add(pid);
      productIds.push(pid);
      if (productIds.length === AI_SEARCH_TOP_K) break;
    }
  }

  return productIds;
}
