import mongoose, { Schema } from 'mongoose';

export const CATEGORIES = ['Electronics', 'Fashion', 'Beauty', 'Home & Living'] as const;
export type MainCategory = typeof CATEGORIES[number];

export const SUBCATEGORIES: Record<MainCategory, readonly string[]> = {
  Electronics: ['smartphones', 'laptops', 'tablets', 'mobile-accessories'],
  Fashion: ['shirts', 'dresses', 'footwear', 'bags', 'watches', 'jewellery', 'eyewear', 'outerwear'],
  Beauty: ['makeup', 'skincare', 'fragrances', 'hair-care', 'body-care', 'nails', 'beauty-tools'],
  'Home & Living': ['furniture', 'home-decor', 'kitchen-dining', 'lighting', 'bedding-bath'],
};

const promotionSchema = new Schema({
  badge: { type: String, trim: true, maxlength: 40 },
  label: { type: String, trim: true, maxlength: 100 },
  startsAt: { type: Date },
  endsAt: { type: Date },
}, { _id: false });

const productSchema = new Schema({
  dummyId: { type: Number, required: true, unique: true, index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { type: String, enum: CATEGORIES, required: true, index: true },
  // Optional for already-saved legacy products; required for newly-created products.
  subcategory: {
    type: String,
    required: function (this: { isNew: boolean }) { return this.isNew; },
    validate: {
      validator(this: { category?: MainCategory }, value: string) {
        return !value || (this.category != null && SUBCATEGORIES[this.category]?.includes(value) === true);
      },
      message: 'The subcategory must belong to the selected main category.',
    },
  },
  sourceCategory: { type: String, required: true },
  // Source identity lets the future importer safely distinguish equal IDs from different providers.
  sourceProvider: {
    type: String,
    trim: true,
    lowercase: true,
    required: function (this: { isNew: boolean }) { return this.isNew; },
    match: /^[a-z0-9][a-z0-9-]{1,39}$/,
  },
  sourceProductId: {
    type: String,
    trim: true,
    required: function (this: { isNew: boolean }) { return this.isNew; },
    maxlength: 120,
  },
  image: { type: String, required: true },
  images: [{ type: String }],
  price: { type: Number, required: true, min: 1 },
  // price remains the selling price used by carts and server-side order totals.
  originalPrice: {
    type: Number,
    min: 1,
    validate: {
      validator(this: { price?: number }, value: number | null | undefined) {
        return value == null || (this.price != null && value > this.price);
      },
      message: 'originalPrice must be greater than the selling price.',
    },
  },
  promotion: { type: promotionSchema, default: undefined },
  pricingMode: { type: String, enum: ['illustrative-demo'] },
  stock: { type: Number, required: true, min: 0 },
  rating: { type: Number, default: 4.5 },
}, { timestamps: true });

productSchema.index({ sourceProvider: 1, sourceProductId: 1 }, {
  name: 'source_provider_product_id_unique',
  unique: true,
  partialFilterExpression: {
    sourceProvider: { $type: 'string' },
    sourceProductId: { $type: 'string' },
  },
});

productSchema.virtual('discountPercent').get(function (this: { price?: number; originalPrice?: number | null }) {
  if (this.price == null || this.originalPrice == null || this.originalPrice <= this.price) return null;
  return Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
});

productSchema.pre('validate', function () {
  if (this.promotion?.startsAt && this.promotion?.endsAt && this.promotion.startsAt >= this.promotion.endsAt) {
    this.invalidate('promotion.endsAt', 'promotion.endsAt must be later than promotion.startsAt.');
  }
});

export const Product = mongoose.model('Product', productSchema);
export type ProductRecord = {
  _id: string; dummyId: number; title: string; description: string; category: MainCategory;
  subcategory: string; sourceCategory: string; sourceProvider?: string; sourceProductId?: string;
  image: string; images: string[]; price: number; originalPrice?: number; discountPercent?: number | null;
  promotion?: { badge?: string; label?: string; startsAt?: Date; endsAt?: Date };
  pricingMode?: 'illustrative-demo'; stock: number; rating: number;
};
