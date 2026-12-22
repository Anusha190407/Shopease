import './config.js';
import mongoose from 'mongoose';
import { Product } from './models/Product.js';
import { Order } from './models/Order.js';

const title = 'Kitchen Sieve';
const replacement = 'This demo listing represents a kitchen sieve for sifting dry ingredients into a bowl or pan. Mesh size, material, capacity and suitability for liquids are not specified.';

function normalize(value: any): any {
  if (value instanceof Date) return value.toISOString();
  if (value && value._bsontype === 'ObjectId') return value.toString();
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, normalize(value[key])]));
  return value;
}
const stable = (value: unknown) => JSON.stringify(normalize(value));
const similarity = (left: string, right: string) => {
  const tokens = (value: string) => new Set(value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((word) => word.length > 2));
  const a = tokens(left); const b = tokens(right);
  return [...a].filter((word) => b.has(word)).length / new Set([...a, ...b]).size;
};

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required.');
  const parsed = new URL(uri);
  if (!['localhost', '127.0.0.1', '::1'].includes(parsed.hostname)) throw new Error('Description correction only permits local MongoDB.');
  const execute = process.argv.includes('--execute');
  await mongoose.connect(uri, { dbName: 'nestro', autoIndex: false });
  try {
    if (mongoose.connection.name !== 'nestro') throw new Error('Connected database is not nestro.');
    const all = await Product.find({}).lean() as any[];
    const sieve = all.find((row) => row.title === title);
    const strainer = all.find((row) => row.title === 'Fine Mesh Strainer');
    if (!sieve || !strainer || !sieve.sourceProvider || !strainer.sourceProvider) throw new Error('Expected both products to be added records.');
    if (sieve.category !== 'Home & Living' || sieve.subcategory !== 'kitchen-dining') throw new Error('Kitchen Sieve category is unexpected.');
    const originals = all.filter((row) => !row.sourceProvider);
    const originalSnapshots = new Map(originals.map((row) => [String(row._id), stable(row)]));
    const prospectiveDescription = replacement;
    const beforeSimilarity = similarity(sieve.description, strainer.description);
    const afterSimilarity = similarity(prospectiveDescription, strainer.description);
    const ids = new Set(all.map((row) => String(row._id)));
    const refs = (await Order.find({}, { items: 1 }).lean() as any[]).flatMap((order) => (order.items || []).map((item: any) => String(item.productId)));
    if (refs.some((id) => !ids.has(id))) throw new Error('An existing order reference is already unresolved.');
    const report = { database: mongoose.connection.name, mode: execute ? 'execute' : 'dry-run', targetIsAddedProduct: true, beforeSimilarity: +beforeSimilarity.toFixed(2), afterSimilarity: +afterSimilarity.toFixed(2), originalProducts: originals.length, orderReferences: refs.length, ready: afterSimilarity < 0.65 };
    console.log(JSON.stringify(report, null, 2));
    if (!report.ready) throw new Error('Description remains too similar; no record changed.');
    if (!execute) { console.log('DRY-RUN: safe to update only the added Kitchen Sieve description.'); return; }

    const result = await Product.collection.updateOne(
      { _id: sieve._id, sourceProvider: sieve.sourceProvider, title },
      { $set: { description: replacement } },
    );
    if (result.matchedCount !== 1 || result.modifiedCount !== 1) throw new Error('Unexpected update count.');
    const after = await Product.find({}).lean() as any[];
    const unchangedOriginals = after.filter((row) => !row.sourceProvider).length === 40 && originals.every((row) => stable(after.find((next) => String(next._id) === String(row._id))) === originalSnapshots.get(String(row._id)));
    const afterIds = new Set(after.map((row) => String(row._id)));
    const afterRefs = (await Order.find({}, { items: 1 }).lean() as any[]).flatMap((order) => (order.items || []).map((item: any) => String(item.productId)));
    const verified = after.length === 200 && unchangedOriginals && afterRefs.every((id) => afterIds.has(id))
      && similarity(after.find((row) => row.title === title).description, after.find((row) => row.title === 'Fine Mesh Strainer').description) < 0.65;
    console.log(JSON.stringify({ verified, matched: result.matchedCount, modified: result.modifiedCount, totalProducts: after.length, originalsUnchanged: unchangedOriginals, unresolvedOrderReferences: afterRefs.filter((id) => !afterIds.has(id)).length }, null, 2));
    if (!verified) throw new Error('Post-update verification failed.');
  } finally { await mongoose.disconnect(); }
}

run().catch((error) => { console.error(`Similar-description correction stopped: ${(error as Error).message}`); process.exitCode = 1; });
