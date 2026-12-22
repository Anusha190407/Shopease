import test from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_ALLOCATION, CURATED_REPLACEMENTS, makeCuratedImage } from '../dist/catalogue-quality.js';
import { CURATED_DESCRIPTION_COUNT, curatedDescription } from '../dist/curated-descriptions.js';
import { legacySubcategory } from '../dist/legacy-subcategory.js';
import { SUBCATEGORIES } from '../dist/models/Product.js';

test('curated replacements fill the intended category and subcategory allocation', () => {
  assert.equal(CURATED_REPLACEMENTS.length, 105);
  const replacementAllocation = {
    Electronics: { laptops: 2, 'mobile-accessories': 7, smartphones: 4, tablets: 2 },
    Fashion: CURATED_ALLOCATION.Fashion,
    Beauty: CURATED_ALLOCATION.Beauty,
    'Home & Living': { 'kitchen-dining': 3, 'home-decor': 3, furniture: 2, lighting: 1, 'bedding-bath': 1 },
  };
  for (const [category, allocation] of Object.entries(CURATED_ALLOCATION)) {
    assert.equal(Object.values(allocation).reduce((sum, count) => sum + count, 0), 40);
    for (const subcategory of Object.keys(allocation)) {
      const entries = CURATED_REPLACEMENTS.filter((item) => item.category === category && item.subcategory === subcategory);
      const expected = replacementAllocation[category][subcategory] || 0;
      assert.equal(entries.length, expected, `${category} / ${subcategory}`);
      assert.equal(new Set(entries.map((item) => item.productType)).size, entries.length, `${category} / ${subcategory} product types`);
    }
  }
});

test('curated product titles and generated image data are distinct', () => {
  assert.equal(new Set(CURATED_REPLACEMENTS.map((item) => `${item.category}:${item.title.toLowerCase()}`)).size, CURATED_REPLACEMENTS.length);
  const images = CURATED_REPLACEMENTS.map((item, index) => makeCuratedImage(item, `test-product-${index}`));
  assert.equal(new Set(images).size, CURATED_REPLACEMENTS.length);
  assert.ok(images.every((image) => image.startsWith('data:image/svg+xml,')));
});

test('all curated descriptions are distinct, specific, and substantial', () => {
  const descriptions = CURATED_REPLACEMENTS.map(curatedDescription);
  assert.equal(CURATED_DESCRIPTION_COUNT, 106);
  assert.equal(new Set(descriptions).size, CURATED_REPLACEMENTS.length);
  assert.ok(descriptions.every((description) => description.length >= 80));
  assert.ok(descriptions.every((description) => !description.startsWith('Fictional demo catalogue item:')));
});

test('the product taxonomy has 23 added-product subcategories plus the populated legacy shirts entry', () => {
  const values = Object.values(SUBCATEGORIES).flat();
  assert.equal(values.length, 24);
  assert.ok(values.includes('shirts'));
  assert.ok(!values.includes('wearables'));
  assert.ok(!values.includes('tops'));
});

test('classifies every original source category without changing product fields', () => {
  const fixtures = [
    ...Array.from({ length: 10 }, (_, index) => ({ category: 'Electronics', sourceCategory: 'smartphones', title: `Phone ${index}` })),
    ...Array.from({ length: 5 }, (_, index) => ({ category: 'Fashion', sourceCategory: 'mens-shirts', title: `Shirt ${index}` })),
    ...['Blue Frock', 'Girl Summer Dress', 'Gray Dress', 'Short Frock', 'Tartan Dress'].map((title) => ({ category: 'Fashion', sourceCategory: 'tops', title })),
    ...['Essence Mascara', 'Eyeshadow Palette', 'Powder Canister', 'Red Lipstick'].map((title) => ({ category: 'Beauty', sourceCategory: 'beauty', title })),
    { category: 'Beauty', sourceCategory: 'beauty', title: 'Red Nail Polish' },
    ...Array.from({ length: 5 }, (_, index) => ({ category: 'Beauty', sourceCategory: 'fragrances', title: `Fragrance ${index}` })),
    ...Array.from({ length: 5 }, (_, index) => ({ category: 'Home & Living', sourceCategory: 'furniture', title: `Furniture ${index}` })),
    ...['Decoration Swing', 'Family Tree Photo Frame', 'House Showpiece Plant', 'Plant Pot', 'Table Lamp'].map((title) => ({ category: 'Home & Living', sourceCategory: 'home-decoration', title })),
  ];
  assert.equal(fixtures.length, 40);
  const mapped = fixtures.map(legacySubcategory);
  assert.ok(mapped.every(Boolean));
  assert.deepEqual({
    smartphones: mapped.filter((value) => value === 'smartphones').length,
    shirts: mapped.filter((value) => value === 'shirts').length,
    dresses: mapped.filter((value) => value === 'dresses').length,
    makeup: mapped.filter((value) => value === 'makeup').length,
    nails: mapped.filter((value) => value === 'nails').length,
    fragrances: mapped.filter((value) => value === 'fragrances').length,
    furniture: mapped.filter((value) => value === 'furniture').length,
    homeDecor: mapped.filter((value) => value === 'home-decor').length,
    lighting: mapped.filter((value) => value === 'lighting').length,
  }, { smartphones: 10, shirts: 5, dresses: 5, makeup: 4, nails: 1, fragrances: 5, furniture: 5, homeDecor: 4, lighting: 1 });
});
