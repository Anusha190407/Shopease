import './config.js';
import mongoose from 'mongoose';
import { Product } from './models/Product.js';
import { selectForty, type DummyProduct } from './catalogue.js';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is required to seed the catalogue.');
const response = await fetch('https://dummyjson.com/products?limit=0');
if (!response.ok) throw new Error(`DummyJSON request failed with ${response.status}.`);
const payload = await response.json() as { products: DummyProduct[] };
const selected = selectForty(payload.products);
if (selected.some(({ product }) => !(product.images?.[0] || product.thumbnail))) throw new Error('At least one selected DummyJSON product has no usable image.');
await mongoose.connect(uri, { dbName: 'nestro' });
for (const item of selected) {
  const { product, category, price, stock } = item;
  const image = product.images?.[0] || product.thumbnail || '';
  await Product.findOneAndUpdate({ dummyId: product.id }, {
    dummyId: product.id, title: product.title, description: product.description, category,
    sourceCategory: product.category, image, images: product.images?.length ? product.images : [image],
    price, stock, rating: product.rating || 4.5,
  }, { upsert: true, new: true, setDefaultsOnInsert: true });
}
const savedCount = await Product.countDocuments({ dummyId: { $in: selected.map(({ product }) => product.id) } });
console.log(`Seeded ${savedCount} products in MongoDB database "${mongoose.connection.name}" across four Nestro categories.`);
await mongoose.disconnect();
