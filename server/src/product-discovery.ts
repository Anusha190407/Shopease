import { CATEGORIES, SUBCATEGORIES, type MainCategory } from './models/Product.js';

export type ProductDiscoveryFilter = Record<string, unknown>;
export type ProductDiscoveryOptions = {
  filter: ProductDiscoveryFilter;
  sort: Record<string, 1 | -1>;
  paginated: boolean;
  page?: number;
  limit?: number;
};

export class ProductQueryError extends Error {
  readonly status = 400;
}

function readString(query: Record<string, unknown>, key: string) {
  const value = query[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new ProductQueryError(`Query parameter "${key}" must be supplied once.`);
  return value;
}

function parsePrice(value: string | undefined, key: string) {
  if (value === undefined || value.trim() === '') return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1_000_000_000) {
    throw new ProductQueryError(`Query parameter "${key}" must be a valid non-negative price.`);
  }
  return parsed;
}

function parsePositiveInteger(value: string | undefined, key: string, maximum: number) {
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(value)) throw new ProductQueryError(`Query parameter "${key}" must be a positive integer.`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new ProductQueryError(`Query parameter "${key}" must be between 1 and ${maximum}.`);
  }
  return parsed;
}

function categoryForSubcategory(subcategory: string): MainCategory | undefined {
  return (Object.entries(SUBCATEGORIES) as [MainCategory, readonly string[]][])
    .find(([, subcategories]) => subcategories.includes(subcategory))?.[0];
}

export function parseProductDiscoveryQuery(query: Record<string, unknown>): ProductDiscoveryOptions {
  const category = readString(query, 'category');
  const subcategory = readString(query, 'subcategory');
  const search = readString(query, 'search')?.trim();
  const minPrice = parsePrice(readString(query, 'minPrice'), 'minPrice');
  const maxPrice = parsePrice(readString(query, 'maxPrice'), 'maxPrice');
  const sortValue = readString(query, 'sort') || '';
  const pageValue = readString(query, 'page');
  const limitValue = readString(query, 'limit');

  if (category && !CATEGORIES.includes(category as MainCategory)) throw new ProductQueryError('The selected category is not supported.');
  if (subcategory) {
    const subcategoryCategory = categoryForSubcategory(subcategory);
    if (!subcategoryCategory) throw new ProductQueryError('The selected subcategory is not supported.');
    if (category && category !== subcategoryCategory) throw new ProductQueryError('The selected subcategory does not belong to the selected category.');
  }
  if (search && search.length > 120) throw new ProductQueryError('Search text must be 120 characters or fewer.');
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new ProductQueryError('minPrice cannot be greater than maxPrice.');
  }
  if (!['', 'price-asc', 'price-desc'].includes(sortValue)) throw new ProductQueryError('The requested sort order is not supported.');

  const page = parsePositiveInteger(pageValue, 'page', 1_000_000);
  const limit = parsePositiveInteger(limitValue, 'limit', 100);
  const paginated = page !== undefined || limit !== undefined;
  const filter: ProductDiscoveryFilter = { category: category || { $in: CATEGORIES } };
  if (subcategory) filter.subcategory = subcategory;
  if (search) filter.title = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {
      ...(minPrice !== undefined ? { $gte: minPrice } : {}),
      ...(maxPrice !== undefined ? { $lte: maxPrice } : {}),
    };
  }

  const sort: Record<string, 1 | -1> = sortValue === 'price-asc'
    ? { price: 1, _id: 1 }
    : sortValue === 'price-desc' ? { price: -1, _id: 1 } : paginated ? { _id: 1 } : {};
  return { filter, sort, paginated, ...(paginated ? { page: page ?? 1, limit: limit ?? 20 } : {}) };
}
