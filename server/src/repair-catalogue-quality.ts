import './config.js';
import mongoose from 'mongoose';
import { Product, CATEGORIES, SUBCATEGORIES } from './models/Product.js';
import { Order } from './models/Order.js';
import { CURATED_ALLOCATION, CURATED_REPLACEMENTS, makeCuratedImage, type CuratedProduct } from './catalogue-quality.js';

type ProductDoc = {
  _id: mongoose.Types.ObjectId;
  dummyId: number;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  sourceCategory: string;
  sourceProvider?: string;
  sourceProductId?: string;
  image: string;
  images?: string[];
  price: number;
  originalPrice?: number;
  promotion?: { badge?: string; label?: string; startsAt?: Date; endsAt?: Date };
  stock: number;
  rating?: number | null;
  [key: string]: unknown;
};

const ELECTRONICS_MISCATEGORIZED = new Set([
  'Amazon Echo Plus',
  'Apple HomePod Mini Cosmic Grey',
  'Apple Watch Series 4 Gold',
]);

function localOnly(uri: string) {
  let parsed: URL;
  try { parsed = new URL(uri); } catch { throw new Error('MONGODB_URI is not a valid MongoDB connection setting.'); }
  if (!['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) || !['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) {
    throw new Error('Catalogue quality repair only permits local MongoDB.');
  }
}

function categoryCounts(rows: ProductDoc[]) {
  return Object.fromEntries(CATEGORIES.map((category) => [category, rows.filter((row) => row.category === category).length]));
}

function stable(value: unknown): string {
  const normalize = (item: any): any => {
    if (item instanceof Date) return item.toISOString();
    if (item && item._bsontype === 'ObjectId') return item.toString();
    if (Array.isArray(item)) return item.map(normalize);
    if (item && typeof item === 'object') return Object.fromEntries(Object.keys(item).sort().map((key) => [key, normalize(item[key])]));
    return item;
  };
  return JSON.stringify(normalize(value));
}

function normalizedTitle(title: string) { return title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }

function targetDocuments(products: ProductDoc[]) {
  const electronics = products.filter((row) => row.category === 'Electronics' && (
    row.sourceProvider === 'nestro-demo' || ELECTRONICS_MISCATEGORIZED.has(row.title)
  ));
  const fashion = products.filter((row) => row.category === 'Fashion' && !!row.sourceProvider);
  const beauty = products.filter((row) => row.category === 'Beauty' && !!row.sourceProvider);
  const home = products.filter((row) => row.category === 'Home & Living' && row.sourceProvider === 'nestro-demo');
  const targets = [...electronics, ...fashion, ...beauty, ...home];
  if (electronics.length !== 15 || fashion.length !== 40 || beauty.length !== 40 || home.length !== 10 || targets.length !== 105) {
    throw new Error(`Unexpected repair scope: electronics=${electronics.length}, fashion=${fashion.length}, beauty=${beauty.length}, home=${home.length}.`);
  }
  return targets;
}

function createUpdates(targets: ProductDoc[]) {
  const remaining = new Map(targets.map((row) => [String(row._id), row]));
  const updates = new Map<string, { product: ProductDoc; data: CuratedProduct; image: string; sourceProductId: string }>();
  const orderedDefinitions = [...CURATED_REPLACEMENTS].sort((a, b) =>
    `${a.category}/${a.subcategory}/${a.title}`.localeCompare(`${b.category}/${b.subcategory}/${b.title}`),
  );
  for (const definition of orderedDefinitions) {
    const match = [...remaining.values()]
      .filter((row) => row.category === definition.category && row.subcategory === definition.subcategory)
      .sort((a, b) => a.dummyId - b.dummyId || String(a._id).localeCompare(String(b._id)))[0];
    if (!match) throw new Error(`No existing added product slot found for ${definition.category} / ${definition.subcategory}.`);
    const key = String(match._id);
    const image = makeCuratedImage(definition, key);
    const sourceProductId = `curated-${match.dummyId}`;
    updates.set(key, { product: match, data: definition, image, sourceProductId });
    remaining.delete(key);
  }
  if (remaining.size !== 0 || updates.size !== CURATED_REPLACEMENTS.length) {
    throw new Error(`Curated replacement definition count mismatch (${updates.size} prepared, ${remaining.size} target slots unmatched).`);
  }
  return updates;
}

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required.');
  localOnly(uri);
  const execute = process.argv.includes('--execute');
  await mongoose.connect(uri, { dbName: 'nestro', autoIndex: false });
  try {
    if (mongoose.connection.name !== 'nestro') throw new Error('Connected database name is not nestro.');
    const allProducts = await Product.find({}).lean() as unknown as ProductDoc[];
    const originalProducts = allProducts.filter((row) => !row.sourceProvider);
    const addedProducts = allProducts.filter((row) => !!row.sourceProvider);
    if (allProducts.length !== 200 || originalProducts.length !== 40 || addedProducts.length !== 160) {
      throw new Error(`Expected 200 products (40 original/160 added); found ${allProducts.length} (${originalProducts.length}/${addedProducts.length}).`);
    }
    const existingCategoryCounts = categoryCounts(allProducts);
    if (Object.values(existingCategoryCounts).some((count) => count !== 50)) throw new Error('Current category totals are not exactly 50 each.');

    const targets = targetDocuments(addedProducts);
    const targetIds = new Set(targets.map((row) => String(row._id)));
    const orders = await Order.find({}, { items: 1 }).lean();
    const refs = orders.flatMap((order: any) => (order.items || []).map((item: any) => String(item.productId)));
    const referencedTargetCount = new Set(refs.filter((id) => targetIds.has(id))).size;
    if (referencedTargetCount !== 0) throw new Error(`Repair stopped: ${referencedTargetCount} target products are referenced by existing orders.`);
    const allProductIds = new Set(allProducts.map((row) => String(row._id)));
    const brokenOrderRefs = [...new Set(refs.filter((id) => !allProductIds.has(id)))];
    if (brokenOrderRefs.length) throw new Error(`Repair stopped: ${brokenOrderRefs.length} existing order references do not resolve.`);

    const updates = createUpdates(targets);
    const originalSnapshots = new Map(originalProducts.map((row) => [String(row._id), stable(row)]));
    const prospective = allProducts.map((row) => {
      const update = updates.get(String(row._id));
      if (!update) return row;
      const { data, image, sourceProductId } = update;
      return {
        ...row,
        title: data.title,
        description: `Fictional demo catalogue item: ${data.productType}. Product details, specifications, brand, performance and availability are illustrative and have not been verified.`,
        category: data.category,
        subcategory: data.subcategory,
        sourceCategory: 'curated-demo',
        sourceProvider: 'nestro-curated',
        sourceProductId,
        image,
        images: [image],
      };
    });

    const validationErrors: string[] = [];
    for (const [id, update] of updates) {
      const prospectiveProduct = prospective.find((row) => String(row._id) === id)!;
      try { await new Product(prospectiveProduct).validate(); }
      catch (error) { validationErrors.push(`${update.data.title}: ${(error as Error).message}`); }
    }
    if (validationErrors.length) throw new Error(`Repair validation failed: ${validationErrors.slice(0, 3).join(' | ')}`);

    const titleGroups = new Map<string, ProductDoc[]>();
    for (const row of prospective) {
      const key = `${row.category}:${normalizedTitle(row.title)}`;
      if (!titleGroups.has(key)) titleGroups.set(key, []);
      titleGroups.get(key)!.push(row);
    }
    const duplicateTitles = [...titleGroups].filter(([, rows]) => rows.length > 1);
    const imageGroups = new Map<string, number>();
    for (const row of prospective) imageGroups.set(row.image, (imageGroups.get(row.image) ?? 0) + 1);
    const repeatedMainImages = [...imageGroups.values()].filter((count) => count > 1).length;
    const sourceIdentities = prospective.filter((row) => row.sourceProvider && row.sourceProductId).map((row) => `${row.sourceProvider}:${row.sourceProductId}`);
    const uniqueSourceIdentities = new Set(sourceIdentities).size;
    const subcategoryCounts = Object.fromEntries(CATEGORIES.flatMap((category) => Object.entries(CURATED_ALLOCATION[category]).map(([subcategory, expected]) => {
      const count = prospective.filter((row) => row.sourceProvider && row.category === category && row.subcategory === subcategory).length;
      return [`${category} / ${subcategory}`, { count, expected }];
    })));
    const invalidAddedSubcategories = prospective.filter((row) => row.sourceProvider && !SUBCATEGORIES[row.category as keyof typeof SUBCATEGORIES]?.includes(row.subcategory || ''));
    const originalUnchanged = originalProducts.every((row) => {
      const after = prospective.find((candidate) => String(candidate._id) === String(row._id));
      return !!after && stable(after) === originalSnapshots.get(String(row._id));
    });
    const ready = updates.size === 105 && duplicateTitles.length === 0 && repeatedMainImages === 0
      && uniqueSourceIdentities === 160 && invalidAddedSubcategories.length === 0 && originalUnchanged
      && Object.values(subcategoryCounts).every((entry) => entry.count === entry.expected);
    const report = {
      database: mongoose.connection.name,
      mode: execute ? 'execute' : 'dry-run',
      totalProducts: allProducts.length,
      originalsPreserved: originalProducts.length,
      targetAddedProducts: updates.size,
      referencedTargets: referencedTargetCount,
      orderReferencesResolved: refs.length - brokenOrderRefs.length,
      categoryCounts: categoryCounts(prospective),
      subcategoryCounts,
      duplicateTitleGroups: duplicateTitles.length,
      repeatedMainImageGroups: repeatedMainImages,
      sourceIdentities: sourceIdentities.length,
      uniqueSourceIdentities,
      allAddedProductsHaveValidSubcategories: invalidAddedSubcategories.length === 0,
      original40Unchanged: originalUnchanged,
      legacyProductsMissingSubcategory: originalProducts.filter((row) => !row.subcategory).length,
      ready,
    };
    console.log(JSON.stringify(report, null, 2));
    if (!ready) throw new Error('Repair dry-run is not safe; no records were changed.');
    if (!execute) { console.log('DRY-RUN: safe to repair 105 added products. No records were changed.'); return; }

    const operations = [...updates].map(([id, update]) => ({
      updateOne: {
        filter: { _id: update.product._id, sourceProvider: update.product.sourceProvider, sourceProductId: update.product.sourceProductId },
        update: { $set: {
          title: update.data.title,
          description: `Fictional demo catalogue item: ${update.data.productType}. Product details, specifications, brand, performance and availability are illustrative and have not been verified.`,
          subcategory: update.data.subcategory,
          sourceCategory: 'curated-demo',
          sourceProvider: 'nestro-curated',
          sourceProductId: update.sourceProductId,
          image: update.image,
          images: [update.image],
        } },
        upsert: false,
      },
    }));
    const result = await Product.bulkWrite(operations, { ordered: true });
    console.log(JSON.stringify({ matched: result.matchedCount, modified: result.modifiedCount }, null, 2));
    if (result.matchedCount !== updates.size || result.modifiedCount !== updates.size) {
      throw new Error('Repair stopped after an unexpected bulk update count; no rollback was attempted.');
    }

    const after = await Product.find({}).lean() as unknown as ProductDoc[];
    const afterOriginals = after.filter((row) => !row.sourceProvider);
    const afterAdded = after.filter((row) => !!row.sourceProvider);
    const afterRefs = await Order.find({}, { items: 1 }).lean();
    const afterOrderIds = new Set(after.map((row) => String(row._id)));
    const unresolvedOrderRefs = (afterRefs as any[]).flatMap((order) => order.items || []).filter((item) => !afterOrderIds.has(String(item.productId))).length;
    const afterTitles = new Set<string>();
    const duplicateAfterTitles: string[] = [];
    for (const row of after) {
      const key = `${row.category}:${normalizedTitle(row.title)}`;
      if (afterTitles.has(key)) duplicateAfterTitles.push(row.title);
      afterTitles.add(key);
    }
    const afterImages = new Set(after.map((row) => row.image));
    const afterIdentities = afterAdded.map((row) => `${row.sourceProvider}:${row.sourceProductId}`);
    const verified = after.length === 200 && afterOriginals.length === 40 && afterAdded.length === 160
      && Object.values(categoryCounts(after)).every((count) => count === 50)
      && afterIdentities.length === 160 && new Set(afterIdentities).size === 160
      && afterImages.size === 200 && duplicateAfterTitles.length === 0 && unresolvedOrderRefs === 0
      && originalProducts.every((row) => {
        const current = after.find((candidate) => String(candidate._id) === String(row._id));
        return !!current && stable(current) === originalSnapshots.get(String(row._id));
      });
    console.log(JSON.stringify({
      verified, products: after.length, categories: categoryCounts(after), original40Unchanged: afterOriginals.length === 40,
      uniqueMainImages: afterImages.size, uniqueSourceIdentities: new Set(afterIdentities).size,
      duplicateTitleCount: duplicateAfterTitles.length, unresolvedOrderReferences: unresolvedOrderRefs,
      legacyProductsMissingSubcategory: afterOriginals.filter((row) => !row.subcategory).length,
    }, null, 2));
    if (!verified) throw new Error('Post-repair verification failed. No rollback was attempted.');
  } finally { await mongoose.disconnect(); }
}

run().catch((error) => { console.error(`Catalogue quality repair stopped: ${(error as Error).message}`); process.exitCode = 1; });
