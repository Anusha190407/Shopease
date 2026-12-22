import test, { before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

process.env.NODE_ENV = 'test';
const { app } = await import('../dist/index.js');
const { Product } = await import('../dist/models/Product.js');
const server = createServer(app);
let baseUrl;
let originalFind;
let originalCountDocuments;
let lastQuery;
let rows = [];
let total = 0;

before(async () => {
  originalFind = Product.find;
  originalCountDocuments = Product.countDocuments;
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); });
afterEach(() => { Product.find = originalFind; Product.countDocuments = originalCountDocuments; });

function mockProductQueries({ result = [], count = result.length } = {}) {
  rows = result;
  total = count;
  lastQuery = { filter: undefined, sort: undefined, skip: undefined, limit: undefined };
  Product.countDocuments = async (filter) => { lastQuery.countFilter = filter; return total; };
  Product.find = (filter) => {
    lastQuery.filter = filter;
    const query = {
      sort(value) { lastQuery.sort = value; return this; },
      skip(value) { lastQuery.skip = value; return this; },
      limit(value) { lastQuery.limit = value; return this; },
      async lean() { return rows; },
    };
    return query;
  };
}

test('keeps the existing unpaginated response as an array', async () => {
  const id = '507f1f77bcf86cd799439011';
  mockProductQueries({ result: [{ _id: { toString: () => id }, title: 'Demo item', category: 'Beauty', price: 300 }], count: 1 });
  const response = await fetch(`${baseUrl}/api/products`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(body));
  assert.equal(body[0].id, id);
  assert.equal(response.headers.get('x-total-count'), '1');
  assert.deepEqual(lastQuery.filter.category, { $in: ['Electronics', 'Fashion', 'Beauty', 'Home & Living'] });
  assert.deepEqual(lastQuery.sort, {});
  assert.equal(lastQuery.skip, undefined);
  assert.equal(lastQuery.limit, undefined);
});

test('combines category, subcategory, search, price, sort and page filters', async () => {
  mockProductQueries({ result: [{ _id: { toString: () => '507f1f77bcf86cd799439011' }, title: 'Face item', price: 500 }], count: 27 });
  const response = await fetch(`${baseUrl}/api/products?category=Beauty&subcategory=skincare&search=face.%2B&minPrice=200&maxPrice=1000&sort=price-asc&page=2&limit=5`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.ok(Array.isArray(body));
  assert.equal(lastQuery.filter.category, 'Beauty');
  assert.equal(lastQuery.filter.subcategory, 'skincare');
  assert.deepEqual(lastQuery.filter.price, { $gte: 200, $lte: 1000 });
  assert.equal(lastQuery.filter.title.$regex, 'face\\.\\+');
  assert.equal(lastQuery.filter.title.$options, 'i');
  assert.deepEqual(lastQuery.sort, { price: 1, _id: 1 });
  assert.equal(lastQuery.skip, 5);
  assert.equal(lastQuery.limit, 5);
  assert.equal(response.headers.get('x-total-count'), '27');
  assert.equal(response.headers.get('x-page'), '2');
  assert.equal(response.headers.get('x-page-size'), '5');
  assert.equal(response.headers.get('x-total-pages'), '6');
});

test('supports subcategory, max price and descending price sorting without a category', async () => {
  mockProductQueries();
  const response = await fetch(`${baseUrl}/api/products?subcategory=smartphones&maxPrice=12000&sort=price-desc`);
  assert.equal(response.status, 200);
  assert.deepEqual(lastQuery.filter, {
    category: { $in: ['Electronics', 'Fashion', 'Beauty', 'Home & Living'] },
    subcategory: 'smartphones',
    price: { $lte: 12000 },
  });
  assert.deepEqual(lastQuery.sort, { price: -1, _id: 1 });
});

test('validates incompatible and malformed discovery parameters before querying', async () => {
  let calls = 0;
  Product.find = () => { calls += 1; throw new Error('query should not run'); };
  Product.countDocuments = async () => { calls += 1; return 0; };
  for (const query of [
    '?category=Unknown',
    '?category=Fashion&subcategory=smartphones',
    '?subcategory=not-real',
    '?minPrice=200&maxPrice=100',
    '?limit=101',
    '?page=0',
    '?sort=invalid',
    '?search=face&search=skin',
  ]) {
    const response = await fetch(`${baseUrl}/api/products${query}`);
    assert.equal(response.status, 400, query);
  }
  assert.equal(calls, 0);
});
