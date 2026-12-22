import test from 'node:test';
import assert from 'node:assert/strict';
import { Product } from '../dist/models/Product.js';

function validProduct(overrides = {}) {
  return new Product({
    dummyId: 900001,
    title: 'Demo smartphone',
    description: 'Illustrative catalogue product.',
    category: 'Electronics',
    subcategory: 'smartphones',
    sourceCategory: 'smartphones',
    sourceProvider: 'demo-catalogue',
    sourceProductId: 'phone-001',
    image: 'https://cdn.example.test/phone.jpg',
    images: ['https://cdn.example.test/phone.jpg'],
    price: 900,
    originalPrice: 1000,
    promotion: { badge: 'Demo offer', label: 'Illustrative discount' },
    pricingMode: 'illustrative-demo',
    stock: 4,
    ...overrides,
  });
}

test('accepts the new catalogue fields and derives a discount percentage', async () => {
  const product = validProduct();
  await product.validate();
  assert.equal(product.discountPercent, 10);
  assert.equal(product.price, 900);
  assert.equal(product.promotion.badge, 'Demo offer');
});

test('requires a valid subcategory for the selected main category', async () => {
  await assert.rejects(validProduct({ category: 'Beauty' }).validate(), /subcategory must belong/);
  await assert.rejects(validProduct({ subcategory: 'not-a-subcategory' }).validate(), /subcategory must belong/);
});

test('requires new products to have a safe source identity', async () => {
  await assert.rejects(validProduct({ sourceProvider: undefined }).validate(), /sourceProvider/);
  await assert.rejects(validProduct({ sourceProductId: undefined }).validate(), /sourceProductId/);
  await assert.rejects(validProduct({ sourceProvider: 'bad provider' }).validate(), /sourceProvider/);
});

test('requires originalPrice to be greater than the selling price', async () => {
  await assert.rejects(validProduct({ originalPrice: 900 }).validate(), /originalPrice must be greater/);
  await assert.rejects(validProduct({ originalPrice: 800 }).validate(), /originalPrice must be greater/);
  const undiscounted = validProduct({ originalPrice: undefined });
  await undiscounted.validate();
  assert.equal(undiscounted.discountPercent, null);
});

test('rejects invalid promotion date ranges', async () => {
  await assert.rejects(validProduct({
    promotion: { startsAt: '2026-06-02T00:00:00.000Z', endsAt: '2026-06-01T00:00:00.000Z' },
  }).validate(), /promotion\.endsAt must be later/);
});

test('source identity index is unique and excludes legacy products without source fields', () => {
  const index = Product.schema.indexes().find(([keys, options]) =>
    keys.sourceProvider === 1 && keys.sourceProductId === 1 && options.unique === true,
  );
  assert.ok(index);
  assert.deepEqual(index[1].partialFilterExpression, {
    sourceProvider: { $type: 'string' },
    sourceProductId: { $type: 'string' },
  });
});
