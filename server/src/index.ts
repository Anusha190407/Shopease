import './config.js';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { Product } from './models/Product.js';
import { Order } from './models/Order.js';
import { parseProductDiscoveryQuery, ProductQueryError } from './product-discovery.js';

const app = express();
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Page-Size', 'X-Total-Pages'],
}));
app.use(express.json({ limit: '32kb' }));
const clean = (doc: any) => ({ ...doc.toObject(), id: doc._id.toString() });

app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 }));
app.get('/api/products', async (req, res, next) => {
  try {
    const options = parseProductDiscoveryQuery(req.query as Record<string, unknown>);
    const total = await Product.countDocuments(options.filter);
    let query = Product.find(options.filter).sort(options.sort);
    if (options.paginated) query = query.skip(((options.page ?? 1) - 1) * (options.limit ?? 20)).limit(options.limit ?? 20);
    const products = await query.lean();
    res.setHeader('X-Total-Count', String(total));
    if (options.paginated) {
      res.setHeader('X-Page', String(options.page));
      res.setHeader('X-Page-Size', String(options.limit));
      res.setHeader('X-Total-Pages', String(Math.ceil(total / (options.limit ?? 20))));
    }
    res.json(products.map((p: any) => ({ ...p, id: p._id.toString() })));
  } catch (error) {
    if (error instanceof ProductQueryError) return res.status(error.status).json({ message: error.message });
    next(error);
  }
});
app.get('/api/products/:id', async (req, res, next) => {
  try {
    const isObjectId = mongoose.isValidObjectId(req.params.id);
    if (!isObjectId && !/^\d+$/.test(req.params.id)) return res.status(404).json({ message: 'Product not found.' });
    const product = await Product.findOne(isObjectId ? { _id: req.params.id } : { dummyId: Number(req.params.id) });
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    const related = await Product.find({ category: product.category, _id: { $ne: product._id } }).limit(4).lean();
    res.json({ product: clean(product), related: related.map((p: any) => ({ ...p, id: p._id.toString() })) });
  } catch (error) { next(error); }
});

const validEmail = (value: unknown) => typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
app.post('/api/orders', async (req, res, next) => {
  const { customer, items } = req.body || {};
  const required = ['name', 'phone', 'email', 'address', 'city', 'state', 'pinCode'];
  if (!customer || required.some((key) => typeof customer[key] !== 'string' || !customer[key].trim()) || customer.name.trim().length < 2 || !validEmail(customer.email) || !/^\+?[\d\s()-]{7,20}$/.test(customer.phone) || !/^\d{6}$/.test(customer.pinCode)) return res.status(400).json({ message: 'Enter valid details in every delivery field.' });
  if (!Array.isArray(items) || items.length < 1 || items.length > 40 || items.some((item: any) => !mongoose.isValidObjectId(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1)) return res.status(400).json({ message: 'Order items are invalid.' });
  const decremented: { id: string; quantity: number }[] = [];
  try {
    const requested = new Map<string, number>();
    for (const item of items) requested.set(item.productId, (requested.get(item.productId) || 0) + item.quantity);
    const ids = [...requested.keys()];
    const products = await Product.find({ _id: { $in: ids } });
    if (products.length !== ids.length) throw Object.assign(new Error('One or more products could not be found.'), { status: 400 });
    for (const product of products) {
      const quantity = requested.get(product._id.toString())!;
      const updated = await Product.updateOne({ _id: product._id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } });
      if (updated.modifiedCount !== 1) throw Object.assign(new Error(`${product.title} does not have enough stock.`), { status: 409 });
      decremented.push({ id: product._id.toString(), quantity });
    }
    const orderItems = products.map((product) => {
      const quantity = requested.get(product._id.toString())!;
      return { productId: product._id, title: product.title, image: product.image, quantity, unitPrice: product.price, lineTotal: product.price * quantity };
    });
    const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const [order] = await Order.create([{ orderId: `NES-${randomUUID().toUpperCase()}`, customer, items: orderItems, subtotal, total: subtotal, status: 'Confirmed' }]);
    res.status(201).json(clean(order));
  } catch (error: any) {
    for (const item of decremented) await Product.updateOne({ _id: item.id }, { $inc: { stock: item.quantity } }).catch(() => undefined);
    res.status(error.status || 500).json({ message: error.message || 'Unable to place order.' });
  }
});
app.get('/api/orders/:orderId', async (req, res, next) => {
  try { const order = await Order.findOne({ orderId: req.params.orderId }); if (!order) return res.status(404).json({ message: 'Order not found.' }); res.json(clean(order)); }
  catch (error) { next(error); }
});
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => { console.error(error); res.status(500).json({ message: 'Something went wrong. Please try again.' }); });

const port = Number(process.env.PORT || 4000);
if (process.env.NODE_ENV !== 'test') {
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (!mongoUri) {
    console.error('MONGODB_URI is missing. Add your MongoDB connection string to the project root .env file.');
    process.exitCode = 1;
  } else {
    mongoose.connect(mongoUri, { dbName: 'nestro' }).then(() => {
      console.log('Connected to MongoDB database "nestro".');
      app.listen(port, () => console.log(`Nestro API running at http://localhost:${port}`));
    }).catch((error: Error) => {
      console.error('MongoDB connection failed:', error.message);
      process.exitCode = 1;
    });
    mongoose.connection.on('error', (error: Error) => console.error('MongoDB connection error:', error.message));
  }
}
export { app };
