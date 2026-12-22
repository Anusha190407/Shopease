import './config.js';
import mongoose from 'mongoose';
import { CATEGORIES, Product, SUBCATEGORIES } from './models/Product.js';
import { Order } from './models/Order.js';
import { CURATED_REPLACEMENTS, makeCuratedImage, type CuratedProduct } from './catalogue-quality.js';
import { curatedDescription } from './curated-descriptions.js';

type ProductRow = {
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
  stock: number;
  [key: string]: unknown;
};

const PHONE_CONDITION_NOTE = 'Demo condition note: condition is unspecified; this listing does not state that the device is new or refurbished.';
const OLD_ADDED_PHONES = new Set(['Samsung Galaxy S7', 'Samsung Galaxy S8', 'Samsung Galaxy S10']);
const PHONE_LENS: CuratedProduct = {
  category: 'Electronics',
  subcategory: 'mobile-accessories',
  productType: 'clip-on phone macro lens kit',
  title: 'Clip-On Phone Camera Lens Kit Demo',
};

function assertLocal(uri: string) {
  let parsed: URL;
  try { parsed = new URL(uri); } catch { throw new Error('MONGODB_URI is invalid.'); }
  if (!['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) || !['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) {
    throw new Error('Catalogue quality finalization only permits local MongoDB.');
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
const cleanTitle = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const categoryCounts = (rows: ProductRow[]) => Object.fromEntries(CATEGORIES.map((category) => [category, rows.filter((row) => row.category === category).length]));

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required.');
  assertLocal(uri);
  const execute = process.argv.includes('--execute');
  await mongoose.connect(uri, { dbName: 'nestro', autoIndex: false });
  try {
    if (mongoose.connection.name !== 'nestro') throw new Error('Connected database is not nestro.');
    const before = await Product.find({}).lean() as unknown as ProductRow[];
    const original = before.filter((row) => !row.sourceProvider);
    const added = before.filter((row) => !!row.sourceProvider);
    if (before.length !== 200 || original.length !== 40 || added.length !== 160) throw new Error('Expected 200 products split into 40 original and 160 added records.');
    if (Object.values(categoryCounts(before)).some((count) => count !== 50)) throw new Error('Category totals are not 50 each.');

    const curated = added.filter((row) => row.sourceProvider === 'nestro-curated');
    if (curated.length !== 105) throw new Error(`Expected 105 curated records; found ${curated.length}.`);
    const replacementByTitle = new Map(CURATED_REPLACEMENTS.map((item) => [item.title, item]));
    const curatedUpdates = curated.map((row) => {
      const definition = replacementByTitle.get(row.title);
      if (!definition) throw new Error(`No approved curated definition found for ${row.title}.`);
      return { row, definition, description: curatedDescription(definition), image: makeCuratedImage(definition, String(row._id)) };
    });
    const cameraPedestal = added.find((row) => row.title === 'TV Studio Camera Pedestal');
    if (!cameraPedestal) throw new Error('TV Studio Camera Pedestal was not found among added products.');
    if (original.some((row) => row.title === 'TV Studio Camera Pedestal')) throw new Error('Refusing to change an original product.');
    const phoneLensDescription = curatedDescription(PHONE_LENS);
    const phoneLensImage = makeCuratedImage(PHONE_LENS, String(cameraPedestal._id));
    const conditionProducts = added.filter((row) => OLD_ADDED_PHONES.has(row.title));
    if (conditionProducts.length !== OLD_ADDED_PHONES.size) throw new Error('Could not identify all three added older smartphone records.');
    const updatedDescriptions = [
      ...curatedUpdates.map((item) => item.description),
      phoneLensDescription,
      ...conditionProducts.map((row) => `${row.description}\n\n${PHONE_CONDITION_NOTE}`),
    ];
    const duplicateUpdatedDescriptions = updatedDescriptions.length - new Set(updatedDescriptions).size;
    if (duplicateUpdatedDescriptions) throw new Error(`Found ${duplicateUpdatedDescriptions} repeated descriptions in the planned updates.`);
    if (curatedUpdates.some((item) => item.description.length < 80)) throw new Error('A curated description is too short to be useful.');

    const orders = await Order.find({}, { items: 1 }).lean() as any[];
    const orderRefs = orders.flatMap((order) => (order.items || []).map((item: any) => String(item.productId)));
    const ids = new Set(before.map((row) => String(row._id)));
    const unresolvedBefore = orderRefs.filter((id) => !ids.has(id));
    if (unresolvedBefore.length) throw new Error(`Found ${unresolvedBefore.length} unresolved existing order references.`);

    const originalSnapshots = new Map(original.map((row) => [String(row._id), stable(row)]));
    const addedProtectedFields = new Map(added.map((row) => [String(row._id), stable({
      price: row.price, originalPrice: row.originalPrice, stock: row.stock, rating: row.rating,
      category: row.category, subcategory: row.subcategory, _id: row._id, dummyId: row.dummyId,
    })]));
    const prospective = before.map((row) => {
      const curatedUpdate = curatedUpdates.find((item) => String(item.row._id) === String(row._id));
      if (curatedUpdate) return { ...row, description: curatedUpdate.description, image: curatedUpdate.image, images: [curatedUpdate.image] };
      if (String(row._id) === String(cameraPedestal._id)) return {
        ...row, title: PHONE_LENS.title, description: phoneLensDescription, sourceCategory: 'curated-demo',
        sourceProvider: 'nestro-curated', sourceProductId: `quality-${row.dummyId}`,
        image: phoneLensImage, images: [phoneLensImage],
      };
      if (OLD_ADDED_PHONES.has(row.title)) return { ...row, description: `${row.description}\n\n${PHONE_CONDITION_NOTE}` };
      return row;
    });

    const identities = prospective.filter((row) => row.sourceProvider).map((row) => `${row.sourceProvider}:${row.sourceProductId}`);
    const duplicateNames = new Set<string>();
    const seenNames = new Set<string>();
    for (const row of prospective) {
      const key = `${row.category}:${cleanTitle(row.title)}`;
      if (seenNames.has(key)) duplicateNames.add(key);
      seenNames.add(key);
    }
    const uniqueImages = new Set(prospective.map((row) => row.image)).size;
    const invalidSubcategories = prospective.filter((row) => !row.subcategory || !SUBCATEGORIES[row.category as keyof typeof SUBCATEGORIES]?.includes(row.subcategory));
    const targetPrices = added.map((row) => row.price);
    const report = {
      database: mongoose.connection.name,
      mode: execute ? 'execute' : 'dry-run',
      products: { total: before.length, originals: original.length, added: added.length },
      original40UnchangedInPlan: original.every((row) => stable(prospective.find((next) => String(next._id) === String(row._id))) === originalSnapshots.get(String(row._id))),
      approvedDescriptions: { curated: curatedUpdates.length, distinct: new Set(curatedUpdates.map((item) => item.description)).size },
      addedOlderPhonesWithConditionNote: conditionProducts.length,
      changedUnsuitableAddedProduct: { previousTitle: cameraPedestal.title, replacementTitle: PHONE_LENS.title, idPreserved: String(cameraPedestal._id) === String(prospective.find((row) => row.title === PHONE_LENS.title)?._id) },
      categories: categoryCounts(prospective),
      all23ApprovedSubcategoriesPresent: prospective.some((row) => row.category === 'Electronics' && row.subcategory === 'mobile-accessories')
        && Object.entries({ Electronics: ['smartphones', 'laptops', 'tablets', 'mobile-accessories'], Fashion: ['shirts', 'dresses', 'footwear', 'bags', 'watches', 'jewellery', 'eyewear', 'outerwear'], Beauty: ['makeup', 'skincare', 'fragrances', 'hair-care', 'body-care', 'nails', 'beauty-tools'], 'Home & Living': ['furniture', 'home-decor', 'kitchen-dining', 'lighting', 'bedding-bath'] }).flatMap(([category, subs]) => subs.map((sub) => prospective.some((row) => row.category === category && row.subcategory === sub))).every(Boolean),
      validSubcategoryRecords: prospective.length - invalidSubcategories.length,
      uniqueProductNames: prospective.length - duplicateNames.size,
      uniqueSourceIdentities: new Set(identities).size,
      uniqueImages: uniqueImages,
      addedPriceReview: { products: targetPrices.length, min: Math.min(...targetPrices), max: Math.max(...targetPrices), pricesAbove50000: targetPrices.filter((price) => price > 50000).length, pricesWillChange: false },
      orderReferencesBefore: orderRefs.length,
      orderReferencesResolveBefore: unresolvedBefore.length === 0,
      originalWoodenSinkWillRemainUnchanged: original.some((row) => row.title === 'Wooden Bathroom Sink With Mirror'),
    };
    const ready = report.approvedDescriptions.curated === 105 && report.approvedDescriptions.distinct === 105
      && report.addedOlderPhonesWithConditionNote === 3 && report.changedUnsuitableAddedProduct.idPreserved
      && Object.values(categoryCounts(prospective)).every((count) => count === 50)
      && report.all23ApprovedSubcategoriesPresent && invalidSubcategories.length === 0
      && duplicateNames.size === 0 && new Set(identities).size === identities.length
      && uniqueImages === prospective.length && unresolvedBefore.length === 0;
    console.log(JSON.stringify({ ...report, ready }, null, 2));
    if (!ready) throw new Error('Dry-run checks failed; no database records were changed.');
    if (!execute) { console.log('DRY-RUN: safe to update added catalogue records only.'); return; }

    const operations = [
      ...curatedUpdates.map(({ row, description, image }) => ({
        updateOne: { filter: { _id: row._id, sourceProvider: 'nestro-curated' }, update: { $set: { description, image, images: [image] } }, upsert: false },
      })),
      {
        updateOne: {
          filter: { _id: cameraPedestal._id, sourceProvider: cameraPedestal.sourceProvider, title: 'TV Studio Camera Pedestal' },
          update: { $set: { title: PHONE_LENS.title, description: phoneLensDescription, sourceCategory: 'curated-demo', sourceProvider: 'nestro-curated', sourceProductId: `quality-${cameraPedestal.dummyId}`, image: phoneLensImage, images: [phoneLensImage] } },
          upsert: false,
        },
      },
      ...conditionProducts.map((row) => ({
        updateOne: { filter: { _id: row._id, sourceProvider: row.sourceProvider, title: row.title }, update: { $set: { description: `${row.description}\n\n${PHONE_CONDITION_NOTE}` } }, upsert: false },
      })),
    ];
    const result = await Product.bulkWrite(operations, { ordered: true, timestamps: false });
    if (result.matchedCount !== operations.length || result.modifiedCount !== operations.length) throw new Error(`Unexpected write counts (${result.matchedCount} matched, ${result.modifiedCount} modified); no rollback attempted.`);

    const after = await Product.find({}).lean() as unknown as ProductRow[];
    const afterAdded = after.filter((row) => !!row.sourceProvider);
    const afterOriginals = after.filter((row) => !row.sourceProvider);
    const afterIds = new Set(after.map((row) => String(row._id)));
    const refsAfter = (await Order.find({}, { items: 1 }).lean() as any[]).flatMap((order) => (order.items || []).map((item: any) => String(item.productId)));
    const originalUnchanged = afterOriginals.length === 40 && original.every((row) => stable(after.find((next) => String(next._id) === String(row._id))) === originalSnapshots.get(String(row._id)));
    const addedIdsAndProtectedFieldsUnchanged = added.every((row) => {
      const current = after.find((next) => String(next._id) === String(row._id));
      if (!current) return false;
      return stable({ price: current.price, originalPrice: current.originalPrice, stock: current.stock, rating: current.rating, category: current.category, subcategory: current.subcategory, _id: current._id, dummyId: current.dummyId }) === addedProtectedFields.get(String(row._id));
    });
    const afterIdentities = afterAdded.map((row) => `${row.sourceProvider}:${row.sourceProductId}`);
    const afterNames = after.map((row) => `${row.category}:${cleanTitle(row.title)}`);
    const invalidAfter = after.filter((row) => !row.subcategory || !SUBCATEGORIES[row.category as keyof typeof SUBCATEGORIES]?.includes(row.subcategory));
    const verified = after.length === 200 && afterAdded.length === 160 && originalUnchanged && addedIdsAndProtectedFieldsUnchanged
      && Object.values(categoryCounts(after)).every((count) => count === 50)
      && curatedUpdates.every(({ row }) => !!after.find((next) => String(next._id) === String(row._id))?.description)
      && new Set(after.map((row) => row.description)).size >= 105
      && invalidAfter.length === 0 && new Set(afterNames).size === 200
      && new Set(afterIdentities).size === 160 && afterIdentities.length === 160
      && new Set(after.map((row) => row.image)).size === 200
      && refsAfter.every((id) => afterIds.has(id));
    console.log(JSON.stringify({
      verified,
      matched: result.matchedCount,
      modified: result.modifiedCount,
      totalProducts: after.length,
      categoryCounts: categoryCounts(after),
      validSubcategoryProducts: after.length - invalidAfter.length,
      uniqueProductNames: new Set(afterNames).size,
      uniqueSourceIdentities: new Set(afterIdentities).size,
      uniqueImageUrls: new Set(after.map((row) => row.image)).size,
      distinctCuratedDescriptions: new Set(after.filter((row) => row.sourceProvider === 'nestro-curated').map((row) => row.description)).size,
      originalsUnchanged: originalUnchanged,
      addedIdsPricesStockAndRatingsPreserved: addedIdsAndProtectedFieldsUnchanged,
      unresolvedOrderReferences: refsAfter.filter((id) => !afterIds.has(id)).length,
      oldAddedPhonesWithConditionNotes: after.filter((row) => OLD_ADDED_PHONES.has(row.title) && row.description.includes(PHONE_CONDITION_NOTE)).length,
    }, null, 2));
    if (!verified) throw new Error('Post-update verification failed; no rollback was attempted.');
  } finally { await mongoose.disconnect(); }
}

run().catch((error) => { console.error(`Final catalogue quality update stopped: ${(error as Error).message}`); process.exitCode = 1; });
