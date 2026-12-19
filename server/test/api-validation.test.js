import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

process.env.NODE_ENV = 'test';
const { app } = await import('../dist/index.js');
const { Product } = await import('../dist/models/Product.js');
const { Order } = await import('../dist/models/Order.js');
const mongoose = (await import('mongoose')).default;
const server = createServer(app);
let baseUrl;
before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); });

const validCustomer = { name: 'Sample Customer', phone: '9876543210', email: 'sample@example.com', address: '12 Demo Road', city: 'Pune', state: 'Maharashtra', pinCode: '411001' };
async function postOrder(customer, items) {
  return fetch(`${baseUrl}/api/orders`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ customer, items }) });
}

test('health endpoint reports API and database state', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  const health = await response.json();
  assert.equal(response.status, 200);
  assert.equal(health.status, 'ok');
  assert.equal(health.database, false);
});

test('rejects an order when customer fields are missing', async () => {
  const response = await postOrder({ ...validCustomer, address: ' ' }, [{ productId: '507f1f77bcf86cd799439011', quantity: 1 }]);
  assert.equal(response.status, 400);
});
test('rejects malformed email, phone, and PIN values', async () => {
  for (const customer of [
    { ...validCustomer, email: 'not-an-email' },
    { ...validCustomer, phone: 'abc' },
    { ...validCustomer, pinCode: '12345' },
  ]) assert.equal((await postOrder(customer, [{ productId: '507f1f77bcf86cd799439011', quantity: 1 }])).status, 400);
});
test('rejects empty and malformed order item lists', async () => {
  assert.equal((await postOrder(validCustomer, [])).status, 400);
  assert.equal((await postOrder(validCustomer, [{ productId: 'invalid', quantity: 1 }])).status, 400);
  assert.equal((await postOrder(validCustomer, [{ productId: '507f1f77bcf86cd799439011', quantity: 0 }])).status, 400);
});

test('creates an order from database prices and decreases stock', async () => {
  const originalFind = Product.find; const originalUpdate = Product.updateOne; const originalCreate = Order.create;
  const id = new mongoose.Types.ObjectId(); const orderMongoId = new mongoose.Types.ObjectId();
  const product = { _id: id, title: 'Sample Jacket', image: 'https://cdn.example/jacket.jpg', price: 1200, stock: 4 };
  let stock = product.stock;
  Product.find = async () => [product];
  Product.updateOne = async (filter, update) => {
    const quantity = -update.$inc.stock;
    if (stock < filter.stock.$gte) return { modifiedCount: 0 };
    stock -= quantity;
    return { modifiedCount: 1 };
  };
  Order.create = async ([data]) => [{ _id: orderMongoId, ...data, toObject() { return { _id: orderMongoId, ...data }; } }];
  try {
    const response = await postOrder(validCustomer, [{ productId: id.toString(), quantity: 2, unitPrice: 1 }]);
    const order = await response.json();
    assert.equal(response.status, 201);
    assert.equal(order.items[0].unitPrice, 1200);
    assert.equal(order.total, 2400);
    assert.equal(stock, 2);
  } finally { Product.find = originalFind; Product.updateOne = originalUpdate; Order.create = originalCreate; }
});

test('rejects quantities above available stock without creating a partial order', async () => {
  const originalFind = Product.find; const originalUpdate = Product.updateOne; const originalCreate = Order.create;
  const id = new mongoose.Types.ObjectId(); const product = { _id: id, title: 'Sample Item', image: '', price: 500, stock: 1 };
  let created = false;
  Product.find = async () => [product];
  Product.updateOne = async () => ({ modifiedCount: 0 });
  Order.create = async () => { created = true; return []; };
  try {
    const response = await postOrder(validCustomer, [{ productId: id.toString(), quantity: 2 }]);
    assert.equal(response.status, 409);
    assert.equal(created, false);
  } finally { Product.find = originalFind; Product.updateOne = originalUpdate; Order.create = originalCreate; }
});

test('retrieves saved order details by the generated order ID', async () => {
  const originalFindOne = Order.findOne;
  const orderId = 'NES-DEMO-ORDER'; const mongoId = new mongoose.Types.ObjectId();
  const data = { orderId, customer: validCustomer, items: [], subtotal: 0, total: 0, status: 'Confirmed' };
  Order.findOne = async (query) => query.orderId === orderId ? { _id: mongoId, ...data, toObject() { return { _id: mongoId, ...data }; } } : null;
  try {
    const response = await fetch(`${baseUrl}/api/orders/${orderId}`);
    const order = await response.json();
    assert.equal(response.status, 200);
    assert.equal(order.orderId, orderId);
    assert.equal(order.customer.email, validCustomer.email);
  } finally { Order.findOne = originalFindOne; }
});
