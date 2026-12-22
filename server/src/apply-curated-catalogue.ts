import './config.js';
import mongoose from 'mongoose';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, Product, SUBCATEGORIES, type MainCategory } from './models/Product.js';
import { Order } from './models/Order.js';

type PlanItem = {
  sourceProductId: string;
  category: MainCategory;
  subcategory: string;
  title: string;
  description: string;
  price: number;
  image: string;
};

type PlanFile = {
  schemaVersion: number;
  selected: PlanItem[];
  excluded: { sourceProductId: string; category: string; title: string; reason: string }[];
};

type ProductDoc = {
  _id: mongoose.Types.ObjectId;
  dummyId: number;
  title: string;
  description: string;
  category: MainCategory;
  subcategory?: string;
  sourceCategory: string;
  sourceProvider?: string;
  sourceProductId?: string;
  image: string;
  images?: string[];
  price: number;
  originalPrice?: number;
  promotion?: unknown;
  pricingMode?: string;
  stock: number;
  rating?: number | null;
  createdAt?: Date;
  updatedAt?: Date;
  [key: string]: unknown;
};

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PLAN_PATH = resolve(ROOT_DIR, 'server/data/curated-catalogue-plan.json');
const PUBLIC_DIR = resolve(ROOT_DIR, 'client/public');

function assertLocalMongoUri(uri: string) {
  let parsed: URL;
  try { parsed = new URL(uri); } catch { throw new Error('MONGODB_URI is not a valid URI.'); }
  if (!['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) || !['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) {
    throw new Error('Refusing to run against non-local MongoDB. Only localhost / 127.0.0.1 / ::1 is permitted.');
  }
}

function normalize(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === 'object' && '_bsontype' in value && (value as { _bsontype: string })._bsontype === 'ObjectId') {
    return String(value);
  }
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(obj).sort().map((key) => [key, normalize(obj[key])]));
  }
  return value;
}

const stable = (value: unknown) => JSON.stringify(normalize(value));
const normTitle = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function countByCategory(items: { category: string }[]) {
  return Object.fromEntries(CATEGORIES.map((category) => [category, items.filter((item) => item.category === category).length]));
}

function verifyPlan(plan: PlanFile) {
  if (plan.selected.length !== 160) throw new Error(`Expected 160 selected products in plan; found ${plan.selected.length}.`);
  const byCat = countByCategory(plan.selected);
  for (const category of CATEGORIES) {
    if (byCat[category] !== 40) throw new Error(`Category "${category}" has ${byCat[category]} planned items; expected 40.`);
  }
  const seenSource = new Set<string>();
  const seenImages = new Set<string>();
  const missingImages: string[] = [];
  const invalidEntries: string[] = [];

  for (const item of plan.selected) {
    if (seenSource.has(item.sourceProductId)) invalidEntries.push(`Duplicate sourceProductId: ${item.sourceProductId}`);
    seenSource.add(item.sourceProductId);
    if (seenImages.has(item.image)) invalidEntries.push(`Duplicate image path: ${item.image}`);
    seenImages.add(item.image);
    if (!SUBCATEGORIES[item.category]?.includes(item.subcategory)) {
      invalidEntries.push(`Invalid subcategory ${item.category}/${item.subcategory} on ${item.sourceProductId}`);
    }
    if (!Number.isInteger(item.price) || item.price <= 0) {
      invalidEntries.push(`Invalid selling price on ${item.sourceProductId}: ${item.price}`);
    }
    if (/\bDemo$/i.test(item.title)) {
      invalidEntries.push(`Trailing "Demo" found in title: ${item.title}`);
    }
    if (item.title.includes('Foldable-Style Demo Smartphone')) {
      invalidEntries.push(`Old title still present: ${item.title}`);
    }
    const diskPath = resolve(PUBLIC_DIR, item.image.replace(/^\/+/, ''));
    if (!existsSync(diskPath) || statSync(diskPath).size < 10_000) {
      missingImages.push(item.image);
    }
  }
  return { byCat, missingImages, invalidEntries };
}

async function run() {
  const execute = process.argv.includes('--execute');
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error('MONGODB_URI is required.');
  assertLocalMongoUri(uri);

  const plan = JSON.parse(readFileSync(PLAN_PATH, 'utf8')) as PlanFile;
  const planCheck = verifyPlan(plan);
  if (planCheck.invalidEntries.length) {
    throw new Error(`Plan validation failed:\n- ${planCheck.invalidEntries.join('\n- ')}`);
  }

  await mongoose.connect(uri, { dbName: 'nestro', autoIndex: false });
  try {
    if (mongoose.connection.name !== 'nestro') throw new Error(`Connected to unexpected database "${mongoose.connection.name}".`);

    const allProducts = await Product.collection.find({}).toArray() as unknown as ProductDoc[];
    const originals = allProducts.filter((doc) => !doc.sourceProvider);
    const nonOriginals = allProducts.filter((doc) => !!doc.sourceProvider);

    if (allProducts.length !== 200 || originals.length !== 40 || nonOriginals.length !== 160) {
      throw new Error(`Unexpected DB state: total=${allProducts.length}, originals=${originals.length}, nonOriginals=${nonOriginals.length}.`);
    }

    const orders = await Order.collection.find({}, { projection: { orderId: 1, items: 1 } }).toArray() as unknown as { orderId: string; items?: { productId: unknown }[] }[];
    const orderRefs = orders.flatMap((order) => (order.items || []).map((item) => ({ orderId: order.orderId, productId: String(item.productId) })));
    const allIds = new Set(allProducts.map((doc) => String(doc._id)));
    const nonOriginalIds = new Set(nonOriginals.map((doc) => String(doc._id)));
    const brokenOrderRefs = orderRefs.filter((ref) => !allIds.has(ref.productId));
    const nonOriginalOrderRefs = orderRefs.filter((ref) => nonOriginalIds.has(ref.productId));

    if (brokenOrderRefs.length) throw new Error(`Aborting: ${brokenOrderRefs.length} broken existing order references detected.`);
    if (nonOriginalOrderRefs.length) throw new Error(`Aborting: ${nonOriginalOrderRefs.length} order references point to non-original slots.`);

    // Check title collisions with original 40
    const origTitles = new Set(originals.map((doc) => `${doc.category}:${normTitle(doc.title)}`));
    const titleCollisions = plan.selected.filter((item) => origTitles.has(`${item.category}:${normTitle(item.title)}`));
    if (titleCollisions.length) throw new Error(`Title collision with original 40: ${titleCollisions.map((t) => t.title).join(', ')}`);

    // Snapshot originals verbatim (including createdAt / updatedAt)
    const originalSnapshots = new Map(originals.map((doc) => [String(doc._id), stable(doc)]));

    // Pair the 160 non-original DB slots 1-to-1 with the 160 plan items within each category (deterministic sort by dummyId, _id)
    const updates: { slot: ProductDoc; next: PlanItem }[] = [];
    for (const category of CATEGORIES) {
      const slots = nonOriginals
        .filter((doc) => doc.category === category)
        .sort((a, b) => a.dummyId - b.dummyId || String(a._id).localeCompare(String(b._id)));
      const planned = plan.selected
        .filter((item) => item.category === category)
        .sort((a, b) => a.sourceProductId.localeCompare(b.sourceProductId));
      if (slots.length !== 40 || planned.length !== 40) {
        throw new Error(`Slot/plan mismatch for ${category}: slots=${slots.length}, planned=${planned.length}.`);
      }
      for (let i = 0; i < 40; i++) {
        updates.push({ slot: slots[i], next: planned[i] });
      }
    }

    const report = {
      mode: execute ? 'execute' : 'dry-run',
      database: mongoose.connection.name,
      currentCounts: { total: allProducts.length, originals: originals.length, nonOriginals: nonOriginals.length },
      plannedByCategory: planCheck.byCat,
      orderReferencesChecked: orderRefs.length,
      brokenOrderRefs: brokenOrderRefs.length,
      nonOriginalOrderRefs: nonOriginalOrderRefs.length,
      imagesReadyOnDisk: 160 - planCheck.missingImages.length,
      imagesMissingOnDisk: planCheck.missingImages.length,
      missingImageSample: planCheck.missingImages.slice(0, 10),
      proposedOperations: {
        updateInPlace: updates.length,
        preservedIdsAndDummyIds: updates.length,
        unsetDiscountsAndPromotions: updates.filter((u) => u.slot.originalPrice != null || u.slot.promotion != null).length,
        ratingsSetToNull: updates.length,
        originalsUntouchedIncludingTimestamps: originals.length,
      },
      sampleChanges: updates.slice(0, 8).map(({ slot, next }) => ({
        _id: String(slot._id),
        dummyId: slot.dummyId,
        from: { title: slot.title, subcategory: slot.subcategory, price: slot.price, sourceProvider: slot.sourceProvider, hasDiscount: slot.originalPrice != null, imageKind: slot.image.startsWith('data:image/svg') ? 'svg' : 'url' },
        to: { title: next.title, subcategory: next.subcategory, price: next.price, sourceProvider: 'nestro-curated', sourceProductId: next.sourceProductId, hasDiscount: false, rating: null, image: next.image },
      })),
      readyToExecute: planCheck.missingImages.length === 0 && planCheck.invalidEntries.length === 0 && brokenOrderRefs.length === 0 && nonOriginalOrderRefs.length === 0,
    };

    console.log(JSON.stringify(report, null, 2));

    if (!execute) {
      console.log(report.readyToExecute
        ? '\nDRY-RUN COMPLETE: Ready for --execute once approved.'
        : `\nDRY-RUN COMPLETE (BLOCKED): ${planCheck.missingImages.length} image files are not yet on disk in client/public/images/. No database changes were made.`);
      return;
    }

    if (!report.readyToExecute) {
      throw new Error(`Refusing --execute: ${planCheck.missingImages.length} images missing on disk.`);
    }

    const bulkOps = updates.map(({ slot, next }) => ({
      updateOne: {
        filter: { _id: slot._id, sourceProvider: { $exists: true } },
        update: {
          $set: {
            title: next.title,
            description: next.description,
            category: next.category,
            subcategory: next.subcategory,
            sourceCategory: 'curated-demo',
            sourceProvider: 'nestro-curated',
            sourceProductId: next.sourceProductId,
            image: next.image,
            images: [next.image],
            price: next.price,
            pricingMode: 'illustrative-demo',
            rating: null,
            updatedAt: new Date(),
          },
          $unset: {
            originalPrice: '',
            promotion: '',
          },
        },
        upsert: false,
      },
    }));

    const result = await Product.collection.bulkWrite(bulkOps, { ordered: true });
    if (result.matchedCount !== 160 || result.modifiedCount !== 160) {
      throw new Error(`Unexpected bulkWrite counts: matched=${result.matchedCount}, modified=${result.modifiedCount}.`);
    }

    // Full post-execution verification
    const afterAll = await Product.collection.find({}).toArray() as unknown as ProductDoc[];
    const afterOriginals = afterAll.filter((doc) => !doc.sourceProvider);
    const afterNonOriginals = afterAll.filter((doc) => !!doc.sourceProvider);
    const originalsExactMatch = afterOriginals.length === 40 && originals.every((orig) => {
      const next = afterOriginals.find((doc) => String(doc._id) === String(orig._id));
      return next != null && stable(next) === originalSnapshots.get(String(orig._id));
    });
    const afterOrders = await Order.collection.find({}, { projection: { items: 1 } }).toArray() as unknown as { items?: { productId: unknown }[] }[];
    const afterIds = new Set(afterAll.map((doc) => String(doc._id)));
    const afterOrderRefs = afterOrders.flatMap((order) => (order.items || []).map((item) => String(item.productId)));
    const afterBrokenRefs = afterOrderRefs.filter((id) => !afterIds.has(id));
    const afterByCat = countByCategory(afterAll);
    const svgCount = afterAll.filter((doc) => typeof doc.image === 'string' && doc.image.startsWith('data:image/svg')).length;
    const discountCount = afterNonOriginals.filter((doc) => doc.originalPrice != null || doc.promotion != null).length;
    const nonNullRatingCount = afterNonOriginals.filter((doc) => doc.rating != null).length;

    const verification = {
      matched: result.matchedCount,
      modified: result.modifiedCount,
      totalAfter: afterAll.length,
      categoryCountsAfter: afterByCat,
      originalsExactMatchIncludingTimestamps: originalsExactMatch,
      brokenOrderRefsAfter: afterBrokenRefs.length,
      svgImagesRemaining: svgCount,
      curatedWithDiscountsOrPromotions: discountCount,
      curatedWithNonNullRating: nonNullRatingCount,
      uniqueImages: new Set(afterAll.map((doc) => doc.image)).size,
      uniqueSourceIdentities: new Set(afterNonOriginals.map((doc) => `${doc.sourceProvider}:${doc.sourceProductId}`)).size,
    };
    console.log('\nPOST-EXECUTION VERIFICATION:\n' + JSON.stringify(verification, null, 2));

    if (!originalsExactMatch || afterBrokenRefs.length || afterAll.length !== 200 || svgCount !== 0 || discountCount !== 0 || nonNullRatingCount !== 0) {
      throw new Error('Post-execution verification failed!');
    }
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  console.error(`Migration stopped: ${(error as Error).message}`);
  process.exitCode = 1;
});
