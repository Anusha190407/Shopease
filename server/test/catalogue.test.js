import test from 'node:test';
import assert from 'node:assert/strict';
import { selectForty, subcategoryFor } from '../dist/catalogue.js';

const sourceCategories = ['smartphones', 'laptops', 'tablets', 'mobile-accessories', 'tops', 'mens-shirts', 'mens-shoes', 'womens-dresses', 'womens-shoes', 'womens-bags', 'womens-watches', 'mens-watches', 'beauty', 'fragrances', 'skin-care', 'skincare', 'home-decoration', 'furniture', 'kitchen-accessories', 'lighting'];
const fixture = sourceCategories.flatMap((category, groupIndex) => Array.from({ length: 3 }, (_, i) => ({
  id: groupIndex * 10 + i + 1, title: `${category} item ${i + 1}`, description: 'Sample description', category, images: [`https://cdn.example/${groupIndex}-${i}.jpg`], price: 1, stock: 1,
})));

test('selects ten products for each of the four main categories', () => {
  const selected = selectForty(fixture);
  assert.equal(selected.length, 40);
  for (const category of ['Electronics', 'Fashion', 'Beauty', 'Home & Living']) {
    assert.equal(selected.filter((item) => item.category === category).length, 10);
  }
});

test('ignores upstream demo prices and stock', () => {
  const selected = selectForty(fixture);
  assert.ok(selected.every((item) => item.price > 0 && item.price !== 1));
  assert.ok(selected.every((item) => item.stock >= 5 && item.stock <= 30));
});

test('fails clearly if the source cannot supply ten products in each category', () => {
  assert.throws(() => selectForty(fixture.slice(0, 5)), /only .* suitable products/);
});

test('maps the legacy DummyJSON tops source into an approved populated subcategory', () => {
  assert.equal(subcategoryFor('tops'), 'dresses');
});
