import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareCatalogueImport } from '../dist/catalogue-importer.js';

const sourceSlugs = {
  Electronics: 'smartphones', Fashion: 'tops', Beauty: 'beauty', 'Home & Living': 'furniture',
};
function existingForty() {
  return ['Electronics', 'Fashion', 'Beauty', 'Home & Living'].flatMap((category, group) =>
    Array.from({ length: 10 }, (_, index) => ({
      _id: `old-${group}-${index}`, dummyId: group * 100 + index + 1, title: `Existing ${category} ${index}`,
      category, sourceProvider: undefined, sourceProductId: undefined,
    })),
  );
}
function sourceProducts(countPerCategory = 10) {
  return ['Electronics', 'Fashion', 'Beauty', 'Home & Living'].flatMap((category, group) =>
    Array.from({ length: countPerCategory }, (_, index) => ({
      id: 1000 + group * 100 + index, title: `Source ${category} ${index}`, description: 'Source-provided description.',
      category: sourceSlugs[category], images: [`https://cdn.example.test/${group}-${index}.jpg`],
    })),
  );
}

test('plans exactly 160 additions without changing the 40 existing records', async () => {
  const existing = existingForty();
  const before = structuredClone(existing);
  const { records, report } = await prepareCatalogueImport(existing, sourceProducts(50), 'nestro');
  assert.equal(report.ready, true);
  assert.equal(report.candidates, 160);
  assert.deepEqual(report.plannedByCategory, {
    Electronics: 40, Fashion: 40, Beauty: 40, 'Home & Living': 40,
  });
  assert.ok(records.every((item) => item.sourceProvider && item.sourceProductId && item.subcategory));
  assert.deepEqual(existing, before);
});

test('stops when existing category counts are not the expected ten each', async () => {
  const existing = existingForty().slice(0, 39);
  const { report } = await prepareCatalogueImport(existing, sourceProducts(50), 'nestro');
  assert.equal(report.ready, false);
  assert.ok(report.validationErrors.some((error) => error.includes('existing products; expected 10')));
});

test('skips source title conflicts with existing products and uses a safe candidate instead', async () => {
  const existing = existingForty();
  const source = sourceProducts(50);
  source[0].title = 'Existing Electronics 0';
  const { records, report } = await prepareCatalogueImport(existing, source, 'nestro');
  assert.equal(report.ready, true);
  assert.ok(!records.some((item) => item.title === 'Existing Electronics 0'));
  assert.deepEqual(report.duplicates, []);
});

test('uses the curated demo set when a source category cannot fill its quota', async () => {
  const existing = existingForty();
  const products = sourceProducts(50).filter((item) => item.category !== 'beauty' || item.id < 1203);
  const { records, report } = await prepareCatalogueImport(existing, products, 'nestro');
  assert.equal(report.ready, true);
  assert.equal(report.candidates, 160);
  assert.ok(records.some((item) => item.sourceProvider === 'nestro-demo'));
  assert.ok(records.filter((item) => item.sourceProvider === 'nestro-demo').every((item) =>
    item.description.includes('have not been verified') && item.pricingMode === 'illustrative-demo',
  ));
});
