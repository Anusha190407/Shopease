import './config.js';
import mongoose from 'mongoose';
import { CATEGORIES, SUBCATEGORIES, Product } from './models/Product.js';
import { Order } from './models/Order.js';
import { legacySubcategory } from './legacy-subcategory.js';
import { CURATED_ALLOCATION } from './catalogue-quality.js';

type ProductDoc = {
  _id: mongoose.Types.ObjectId;
  category: string;
  title: string;
  sourceCategory: string;
  sourceProvider?: string;
  sourceProductId?: string;
  subcategory?: string;
  [key: string]: unknown;
};

function assertLocal(uri: string) {
  let parsed: URL;
  try { parsed = new URL(uri); } catch { throw new Error('MONGODB_URI is not valid.'); }
  if (!['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) || !['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) {
    throw new Error('Legacy subcategory enrichment only permits local MongoDB.');
  }
}

function normalize(value: any): any {
  if (value instanceof Date) return value.toISOString();
  if (value && value._bsontype === 'ObjectId') return value.toString();
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, normalize(value[key])]));
  return value;
}
const stable = (value: unknown) => JSON.stringify(normalize(value));

function categoryCounts(rows: ProductDoc[]) {
  return Object.fromEntries(CATEGORIES.map((category) => [
    category,
    rows.filter((row) => row.category === category).length,
  ]));
}

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required.');
  assertLocal(uri);
  const execute = process.argv.includes('--execute');
  await mongoose.connect(uri, { dbName: 'nestro', autoIndex: false });
  try {
    if (mongoose.connection.name !== 'nestro') throw new Error('Connected database name is not nestro.');
    const before = await Product.find({}).lean() as unknown as ProductDoc[];
    const originals = before.filter((row) => !row.sourceProvider);
    const added = before.filter((row) => !!row.sourceProvider);
    if (before.length !== 200 || originals.length !== 40 || added.length !== 160) {
      throw new Error(`Expected local 200-product catalogue (40 original/160 added); found ${before.length} (${originals.length}/${added.length}).`);
    }
    if (originals.some((row) => row.subcategory)) throw new Error('Some original products already have subcategories; refusing a partial legacy enrichment.');
    if (added.some((row) => !row.subcategory || !SUBCATEGORIES[row.category as keyof typeof SUBCATEGORIES]?.includes(row.subcategory))) {
      throw new Error('One or more added products has an invalid subcategory.');
    }
    const identityValues = added.map((row) => `${row.sourceProvider}:${row.sourceProductId}`);
    if (new Set(identityValues).size !== 160) throw new Error('Added source identities are not unique.');

    const mapping = originals.map((row) => ({ product: row, subcategory: legacySubcategory(row) }));
    const unmapped = mapping.filter((item) => !item.subcategory || !SUBCATEGORIES[item.product.category as keyof typeof SUBCATEGORIES]?.includes(item.subcategory));
    if (mapping.length !== 40 || unmapped.length) throw new Error(`Cannot safely classify ${unmapped.length} of the original products.`);
    const snapshots = new Map(originals.map((row) => [String(row._id), stable(row)]));
    const prospective = before.map((row) => {
      const legacy = mapping.find((item) => String(item.product._id) === String(row._id));
      return legacy ? { ...row, subcategory: legacy.subcategory } : row;
    });
    const duplicateTitles = new Set<string>();
    const titleSeen = new Set<string>();
    for (const row of prospective) {
      const key = `${row.category}:${row.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}`;
      if (titleSeen.has(key)) duplicateTitles.add(key);
      titleSeen.add(key);
    }
    const imageCount = new Set(prospective.map((row) => row.image)).size;
    const refs = (await Order.find({}, { items: 1 }).lean() as any[]).flatMap((order) => (order.items || []).map((item: any) => String(item.productId)));
    const productIds = new Set(prospective.map((row) => String(row._id)));
    const unresolvedRefs = [...new Set(refs.filter((id) => !productIds.has(id)))].length;
    const subcategoryCounts = Object.fromEntries(CATEGORIES.flatMap((category) => SUBCATEGORIES[category].map((subcategory) => [
      `${category} / ${subcategory}`,
      prospective.filter((row) => row.category === category && row.subcategory === subcategory).length,
    ])));
    const categorySummary = categoryCounts(prospective);
    const originalExistingFieldsUnchanged = originals.every((row) => {
      const enriched = prospective.find((candidate) => String(candidate._id) === String(row._id));
      if (!enriched) return false;
      const { subcategory: _newField, ...priorFields } = enriched;
      return stable(priorFields) === snapshots.get(String(row._id));
    });
    const report = {
      database: mongoose.connection.name,
      mode: execute ? 'execute' : 'dry-run',
      products: before.length,
      originalProductsToEnrich: mapping.length,
      mappedOriginalProducts: mapping.length - unmapped.length,
      categories: categorySummary,
      subcategories: subcategoryCounts,
      sourceIdentitiesUnique: new Set(identityValues).size === identityValues.length,
      mainImagesUnique: imageCount === prospective.length,
      duplicateTitleGroups: duplicateTitles.size,
      unresolvedOrderReferences: unresolvedRefs,
      existingOriginalFieldsUnchanged: originalExistingFieldsUnchanged,
      ready: mapping.length === 40 && unmapped.length === 0 && originalExistingFieldsUnchanged
        && new Set(identityValues).size === 160 && imageCount === 200 && duplicateTitles.size === 0 && unresolvedRefs === 0
        && Object.values(categorySummary).every((count) => count === 50)
        && prospective.every((row) => !!row.subcategory && SUBCATEGORIES[row.category as keyof typeof SUBCATEGORIES]?.includes(row.subcategory)),
    };
    console.log(JSON.stringify(report, null, 2));
    if (!report.ready) throw new Error('Legacy subcategory dry-run failed; no records were changed.');
    if (!execute) { console.log('DRY-RUN: safe to add only subcategory to the original 40. No records were changed.'); return; }

    const result = await Product.bulkWrite(mapping.map(({ product, subcategory }) => ({
      updateOne: {
        filter: { _id: product._id, sourceProvider: { $exists: false }, subcategory: { $exists: false } },
        update: { $set: { subcategory } },
        upsert: false,
      },
    })), { ordered: true, timestamps: false });
    console.log(JSON.stringify({ matched: result.matchedCount, modified: result.modifiedCount }, null, 2));
    if (result.matchedCount !== 40 || result.modifiedCount !== 40) throw new Error('Unexpected update count; no rollback was attempted.');

    const after = await Product.find({}).lean() as unknown as ProductDoc[];
    const afterOrders = await Order.find({}, { items: 1 }).lean() as any[];
    const afterIds = new Set(after.map((row) => String(row._id)));
    const afterRefs = afterOrders.flatMap((order) => (order.items || []).map((item: any) => String(item.productId)));
    const identitiesAfter = after.filter((row) => row.sourceProvider).map((row) => `${row.sourceProvider}:${row.sourceProductId}`);
    const checkedOriginals = after.filter((row) => !row.sourceProvider);
    const originalIdsAndFieldsUnchanged = checkedOriginals.length === 40 && originals.every((row) => {
      const enriched = after.find((candidate) => String(candidate._id) === String(row._id));
      if (!enriched || enriched.subcategory !== mapping.find((item) => String(item.product._id) === String(row._id))?.subcategory) return false;
      const { subcategory: _added, ...oldFields } = enriched;
      return stable(oldFields) === snapshots.get(String(row._id));
    });
    const validAllSubcategories = after.every((row) => !!row.subcategory && SUBCATEGORIES[row.category as keyof typeof SUBCATEGORIES]?.includes(row.subcategory));
    const verified = after.length === 200 && originalIdsAndFieldsUnchanged && validAllSubcategories
      && Object.values(categoryCounts(after)).every((count) => count === 50)
      && new Set(identitiesAfter).size === 160 && identitiesAfter.length === 160
      && new Set(after.map((row) => row.image)).size === 200 && new Set(after.map((row) => `${row.category}:${row.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}`)).size === 200
      && afterRefs.every((id) => afterIds.has(id));
    console.log(JSON.stringify({
      verified,
      totalProducts: after.length,
      categoryCounts: categoryCounts(after),
      allProductsHaveValidSubcategories: validAllSubcategories,
      all23ApprovedAllocationSubcategoriesPresent: Object.entries(CURATED_ALLOCATION).flatMap(([category, allocation]) =>
        Object.keys(allocation).map((subcategory) => after.some((row) => row.category === category && row.subcategory === subcategory)),
      ).every(Boolean),
      uniqueSourceIdentities: new Set(identitiesAfter).size,
      uniqueMainImages: new Set(after.map((row) => row.image)).size,
      unresolvedOrderReferences: afterRefs.filter((id) => !afterIds.has(id)).length,
      originalIdsAndExistingFieldsUnchanged: originalIdsAndFieldsUnchanged,
      originalSubcategoryCounts: Object.fromEntries(CATEGORIES.map((category) => [category, checkedOriginals.filter((row) => row.category === category).length])),
    }, null, 2));
    if (!verified) throw new Error('Post-enrichment verification failed. No rollback was attempted.');
  } finally { await mongoose.disconnect(); }
}

run().catch((error) => { console.error(`Legacy subcategory enrichment stopped: ${(error as Error).message}`); process.exitCode = 1; });
