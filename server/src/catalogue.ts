import type { MainCategory } from './models/Product.js';

export type DummyProduct = { id: number; title: string; description: string; category: string; images?: string[]; thumbnail?: string; rating?: number };
const groups: Record<MainCategory, string[]> = {
  Electronics: ['smartphones', 'laptops', 'tablets', 'mobile-accessories'],
  Fashion: ['tops', 'mens-shirts', 'mens-shoes', 'womens-dresses', 'womens-shoes', 'womens-bags', 'womens-watches', 'mens-watches'],
  Beauty: ['beauty', 'fragrances', 'skin-care', 'skincare'],
  'Home & Living': ['home-decoration', 'furniture', 'kitchen-accessories', 'lighting'],
};
export function categoryFor(sourceCategory: string): MainCategory | undefined {
  return (Object.entries(groups) as [MainCategory, string[]][]).find(([, slugs]) => slugs.includes(sourceCategory))?.[0];
}

export function selectForty(products: DummyProduct[]) {
  const selected: { product: DummyProduct; category: MainCategory; price: number; stock: number }[] = [];
  for (const [category, slugs] of Object.entries(groups) as [MainCategory, string[]][]) {
    const matched = products.filter((p) => slugs.includes(p.category));
    const unique: DummyProduct[] = [];
    const seen = new Set<number>();
    for (const slug of slugs) {
      for (const product of matched.filter((p) => p.category === slug)) {
        if (!seen.has(product.id)) { unique.push(product); seen.add(product.id); }
      }
    }
    if (unique.length < 10) throw new Error(`DummyJSON returned only ${unique.length} suitable products for ${category}; expected 10.`);
    unique.slice(0, 10).forEach((product, index) => selected.push({
      product, category,
      // Demo INR prices and stock are generated locally; upstream sample numbers are ignored.
      price: [799, 1299, 1899, 2499, 3299, 4599, 5999, 7499, 8999, 11999][(index + product.id) % 10],
      stock: 5 + ((product.id * 7 + index * 3) % 26),
    }));
  }
  return selected;
}
