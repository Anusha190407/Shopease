import './config.js';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, SUBCATEGORIES, Product, type MainCategory } from './models/Product.js';
import { categoryFor, subcategoryFor, type DummyProduct } from './catalogue.js';
import { createDemoCandidates } from './catalogue-demo.js';

type ExistingProduct = { _id: unknown; dummyId: number; title: string; category: string; sourceProvider?: string; sourceProductId?: string };
type ImportRecord = Record<string, unknown> & {
  dummyId: number; title: string; category: MainCategory; subcategory: string;
  sourceProvider: string; sourceProductId: string; sourceCategory: string;
};
type SourcePayload = { products?: DummyProduct[]; total?: number };
const SUBCATEGORY_BASE_PRICE: Record<string, number> = {
  smartphones: 6999, laptops: 23999, tablets: 7999, 'mobile-accessories': 399,
  tops: 599, shirts: 799, dresses: 1199, footwear: 999, bags: 799, watches: 999,
  jewellery: 399, eyewear: 499, outerwear: 1599, makeup: 349, skincare: 399,
  fragrances: 599, 'hair-care': 249, 'body-care': 199, nails: 149, 'beauty-tools': 249,
  furniture: 2299, 'home-decor': 399, 'kitchen-dining': 299, lighting: 899, 'bedding-bath': 399,
};

export type CatalogueDryRunReport = {
  database: string;
  sourceCount: number;
  existingCount: number;
  existingByCategory: Record<string, number>;
  eligibleSourceByCategory: Record<string, number>;
  plannedByCategory: Record<string, number>;
  plannedBySubcategory: Record<string, number>;
  candidates: number;
  validationErrors: string[];
  duplicates: string[];
  ready: boolean;
};

function demoPrice(subcategory: string, stableNumber: number) {
  const base = SUBCATEGORY_BASE_PRICE[subcategory];
  const span = Math.max(250, Math.round(base * 0.28));
  const price = base + ((stableNumber * 137) % span);
  const discounted = stableNumber % 3 === 0;
  return {
    price,
    ...(discounted ? { originalPrice: Math.ceil(price * 1.15), promotion: { badge: 'Demo offer', label: 'Illustrative demo promotion' } } : {}),
    pricingMode: 'illustrative-demo' as const,
  };
}

function sourceRecord(product: DummyProduct, category: MainCategory, subcategory: string): ImportRecord {
  const image = product.images?.[0] || product.thumbnail || '';
  if (!image) throw new Error(`Source product ${product.id} has no image.`);
  return {
    dummyId: product.id,
    title: product.title,
    description: `DummyJSON demo description (not independently verified): ${product.description}`,
    category,
    subcategory,
    sourceCategory: product.category,
    sourceProvider: 'dummyjson',
    sourceProductId: String(product.id),
    image,
    images: product.images?.length ? product.images : [image],
    ...demoPrice(subcategory, product.id),
    stock: 5 + ((product.id * 7) % 26),
    rating: null,
  };
}

function categoryCounts(products: ExistingProduct[]) {
  return Object.fromEntries(CATEGORIES.map((category) => [category, products.filter((p) => p.category === category).length]));
}

function isValidImage(value: unknown) {
  if (typeof value !== 'string') return false;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

export async function prepareCatalogueImport(existing: ExistingProduct[], products: DummyProduct[], database: string) {
  const existingByCategory = categoryCounts(existing);
  const occupiedDummyIds = new Set(existing.map((p) => p.dummyId));
  const occupiedSourceIds = new Set(existing.filter((p) => p.sourceProvider && p.sourceProductId).map((p) => `${p.sourceProvider}:${p.sourceProductId}`));
  const seenSource = new Set<string>();
  const seenDummy = new Set<number>();
  const seenTitles = new Set(existing.map((p) => `${p.category}:${p.title.trim().toLowerCase()}`));
  const candidateRecords: ImportRecord[] = [];
  const eligibleSourceByCategory: Record<string, number> = {};
  const plannedByCategory: Record<string, number> = {};
  const plannedBySubcategory: Record<string, number> = {};
  const duplicates: string[] = [];
  const validationErrors: string[] = [];

  const sourceGroups = new Map<MainCategory, { product: DummyProduct; subcategory: string }[]>();
  for (const category of CATEGORIES) sourceGroups.set(category, []);
  const seenUpstreamIds = new Set<number>();
  const reservedSourceTitles = new Set(existing.map((p) => `${p.category}:${p.title.trim().toLowerCase()}`));
  for (const product of products) {
    const category = categoryFor(product.category);
    const subcategory = subcategoryFor(product.category);
    if (!category || !subcategory || seenUpstreamIds.has(product.id) || occupiedDummyIds.has(product.id)
      || occupiedSourceIds.has(`dummyjson:${product.id}`)) continue;
    seenUpstreamIds.add(product.id);
    const titleKey = `${category}:${product.title.trim().toLowerCase()}`;
    if (!product.title.trim() || reservedSourceTitles.has(titleKey)) continue;
    reservedSourceTitles.add(titleKey);
    sourceGroups.get(category)?.push({ product, subcategory });
  }
  for (const group of sourceGroups.values()) group.sort((a, b) => a.product.id - b.product.id);

  const sourceImageBySubcategory: Record<string, string[]> = {};
  const sourceImageByCategory = Object.fromEntries(CATEGORIES.map((c) => [c, [] as string[]])) as Record<MainCategory, string[]>;
  for (const product of products) {
    const category = categoryFor(product.category);
    const subcategory = subcategoryFor(product.category);
    const image = product.images?.[0] || product.thumbnail;
    if (!category || !subcategory || !image || !isValidImage(image)) continue;
    sourceImageBySubcategory[subcategory] ??= [];
    sourceImageBySubcategory[subcategory].push(image);
    sourceImageByCategory[category].push(image);
  }
  const demoImages = Object.fromEntries(CATEGORIES.map((category) => [category, sourceImageByCategory[category]])) as Record<MainCategory, string[]>;
  const demos = createDemoCandidates(demoImages);

  for (const category of CATEGORIES) {
    const existingCount = existingByCategory[category] ?? 0;
    if (existingCount !== 10) validationErrors.push(`${category} has ${existingCount} existing products; expected 10 before import.`);
    const target = 50 - existingCount;
    const available = sourceGroups.get(category) ?? [];
    eligibleSourceByCategory[category] = available.length;
    const selectedSource = available.slice(0, target).map(({ product, subcategory }) => sourceRecord(product, category, subcategory));
    const selectedTitleKeys = new Set(selectedSource.map((row) => `${row.category}:${row.title.trim().toLowerCase()}`));
    const needDemo = target - selectedSource.length;
    const selectedDemos = demos.filter((item) => item.category === category
      && !reservedSourceTitles.has(`${item.category}:${item.title.trim().toLowerCase()}`)
      && !selectedTitleKeys.has(`${item.category}:${item.title.trim().toLowerCase()}`)).slice(0, needDemo).map((item) => {
      const images = sourceImageBySubcategory[item.subcategory] ?? [];
      const image = images.length ? images[(item.dummyId - 1_000_001) % images.length] : demoImages[category][(item.dummyId - 1_000_001) % demoImages[category].length];
      return { ...item, image, images: [image], rating: null } as ImportRecord;
    });
    if (needDemo > selectedDemos.length) validationErrors.push(`${category} needs ${needDemo} curated demo products but only ${selectedDemos.length} are configured.`);
    candidateRecords.push(...selectedSource, ...selectedDemos);
    plannedByCategory[category] = selectedSource.length + selectedDemos.length;
    for (const row of [...selectedSource, ...selectedDemos]) {
      plannedBySubcategory[`${category} / ${row.subcategory}`] = (plannedBySubcategory[`${category} / ${row.subcategory}`] ?? 0) + 1;
    }
  }

  for (const row of candidateRecords) {
    const identity = `${row.sourceProvider}:${row.sourceProductId}`;
    const titleKey = `${row.category}:${row.title.trim().toLowerCase()}`;
    if (occupiedDummyIds.has(row.dummyId) || seenDummy.has(row.dummyId)) duplicates.push(`dummyId ${row.dummyId} (${row.title})`);
    if (occupiedSourceIds.has(identity) || seenSource.has(identity)) duplicates.push(`source identity ${identity}`);
    if (seenTitles.has(titleKey)) duplicates.push(`title ${row.category} / ${row.title}`);
    seenDummy.add(row.dummyId);
    seenSource.add(identity);
    seenTitles.add(titleKey);
    if (!SUBCATEGORIES[row.category]?.includes(row.subcategory)) validationErrors.push(`${row.title}: invalid subcategory ${row.subcategory}.`);
    if (!Number.isInteger(row.price) || (row.price as number) <= 0) validationErrors.push(`${row.title}: selling price must be a positive integer.`);
    if (row.originalPrice != null && (typeof row.originalPrice !== 'number' || row.originalPrice <= (row.price as number))) validationErrors.push(`${row.title}: originalPrice must exceed selling price.`);
    if (!isValidImage(row.image)) validationErrors.push(`${row.title}: image must be an HTTPS URL.`);
    if (!row.sourceProvider || !row.sourceProductId) validationErrors.push(`${row.title}: source identity is missing.`);
    try { await new Product(row).validate(); }
    catch (error) { validationErrors.push(`${row.title}: ${(error as Error).message.replace(/\s+/g, ' ').slice(0, 240)}`); }
  }

  const ready = existing.length === 40
    && candidateRecords.length === 160
    && CATEGORIES.every((category) => plannedByCategory[category] === 40)
    && validationErrors.length === 0
    && duplicates.length === 0;
  return {
    records: candidateRecords,
    report: {
      database, sourceCount: products.length, existingCount: existing.length, existingByCategory,
      eligibleSourceByCategory, plannedByCategory, plannedBySubcategory,
      candidates: candidateRecords.length, validationErrors, duplicates, ready,
    } satisfies CatalogueDryRunReport,
  };
}

function assertLocalMongoUri(uri: string) {
  let parsed: URL;
  try { parsed = new URL(uri); } catch { throw new Error('MONGODB_URI is not a valid MongoDB connection setting.'); }
  if (!['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) || !['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) {
    throw new Error('Catalogue importer only permits a local MongoDB connection through MONGODB_URI.');
  }
}

async function fetchDummyProducts(): Promise<DummyProduct[]> {
  const response = await fetch('https://dummyjson.com/products?limit=0');
  if (!response.ok) throw new Error(`DummyJSON request failed (HTTP ${response.status}).`);
  const payload = await response.json() as SourcePayload;
  if (!Array.isArray(payload.products)) throw new Error('DummyJSON returned an invalid products response.');
  return payload.products;
}

async function main() {
  const execute = process.argv.includes('--execute');
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required.');
  assertLocalMongoUri(uri);
  await mongoose.connect(uri, { dbName: 'nestro', autoIndex: false });
  try {
    const products = await fetchDummyProducts();
    const existing = await Product.find({}, { _id: 1, dummyId: 1, title: 1, category: 1, sourceProvider: 1, sourceProductId: 1 }).lean() as ExistingProduct[];
    const { records, report } = await prepareCatalogueImport(existing, products, mongoose.connection.name);
    console.log(JSON.stringify(report, null, 2));
    if (!report.ready) throw new Error('Dry-run is not ready; no records were inserted.');
    if (!execute) {
      console.log('DRY-RUN: 160 valid candidates are ready. No records were inserted or updated.');
      return;
    }
    const result = await Product.insertMany(records, { ordered: true });
    console.log(JSON.stringify({ inserted: result.length, totalAfter: await Product.countDocuments() }, null, 2));
  } finally { await mongoose.disconnect(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => { console.error(`Catalogue importer stopped: ${(error as Error).message}`); process.exitCode = 1; });
}
