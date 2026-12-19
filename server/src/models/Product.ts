import mongoose, { Schema } from 'mongoose';

export const CATEGORIES = ['Electronics', 'Fashion', 'Beauty', 'Home & Living'] as const;
export type MainCategory = typeof CATEGORIES[number];

const productSchema = new Schema({
  dummyId: { type: Number, required: true, unique: true, index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { type: String, enum: CATEGORIES, required: true, index: true },
  sourceCategory: { type: String, required: true },
  image: { type: String, required: true },
  images: [{ type: String }],
  price: { type: Number, required: true, min: 1 },
  stock: { type: Number, required: true, min: 0 },
  rating: { type: Number, default: 4.5 },
}, { timestamps: true });

export const Product = mongoose.model('Product', productSchema);
export type ProductRecord = {
  _id: string; dummyId: number; title: string; description: string; category: MainCategory;
  sourceCategory: string; image: string; images: string[]; price: number; stock: number; rating: number;
};
