import type { MainCategory } from './models/Product.js';

type DemoTemplate = { subcategory: string; titles: string[] };
export type DemoCandidate = {
  dummyId: number;
  title: string;
  description: string;
  category: MainCategory;
  subcategory: string;
  sourceCategory: 'curated-demo';
  sourceProvider: 'nestro-demo';
  sourceProductId: string;
  price: number;
  originalPrice?: number;
  promotion?: { badge: string; label: string };
  pricingMode: 'illustrative-demo';
  stock: number;
};

const templates: Record<MainCategory, DemoTemplate[]> = {
  Electronics: [
    { subcategory: 'smartphones', titles: ['Everyday Smartphone', 'Compact Smartphone', 'Large-Screen Smartphone', 'Basic Smartphone'] },
    { subcategory: 'laptops', titles: ['Everyday Laptop', 'Compact Laptop'] },
    { subcategory: 'tablets', titles: ['Everyday Tablet', 'Compact Tablet'] },
    { subcategory: 'mobile-accessories', titles: ['Wireless Earbuds', 'Phone Charging Cable', 'Protective Phone Case', 'Portable Power Bank'] },
  ],
  Fashion: [{ subcategory: 'outerwear', titles: ['Lightweight Everyday Jacket', 'Simple Layering Cardigan'] }],
  Beauty: [
    { subcategory: 'makeup', titles: ['Everyday Face Palette', 'Neutral Eye Palette', 'Tinted Lip Balm', 'Classic Lip Colour', 'Makeup Brush Set', 'Face Powder Compact', 'Soft Finish Blush', 'Simple Makeup Kit'] },
    { subcategory: 'skincare', titles: ['Daily Face Cleanser', 'Light Moisturiser', 'Hydrating Face Serum', 'Gentle Face Toner', 'Daily Sunscreen Demo', 'Face Mask Set', 'Basic Skin Care Kit', 'Overnight Face Cream'] },
    { subcategory: 'fragrances', titles: ['Floral Fragrance Demo', 'Fresh Fragrance Demo', 'Woody Fragrance Demo', 'Everyday Scent Set', 'Travel Fragrance Set', 'Light Citrus Fragrance', 'Classic Fragrance Bottle'] },
    { subcategory: 'hair-care', titles: ['Everyday Shampoo', 'Gentle Hair Conditioner', 'Hair Care Pair', 'Basic Hair Brush', 'Hair Styling Comb'] },
    { subcategory: 'body-care', titles: ['Daily Body Lotion', 'Gentle Body Wash', 'Hand Care Pair', 'Body Care Set', 'Moisturising Hand Cream'] },
    { subcategory: 'nails', titles: ['Nail Colour Pair', 'Basic Nail Care Set'] },
    { subcategory: 'beauty-tools', titles: ['Makeup Sponge Set', 'Compact Beauty Mirror'] },
  ],
  'Home & Living': [
    { subcategory: 'home-decor', titles: ['Decorative Cushion Cover', 'Small Table Vase', 'Minimal Wall Print'] },
    { subcategory: 'furniture', titles: ['Compact Side Table', 'Everyday Storage Shelf'] },
    { subcategory: 'kitchen-dining', titles: ['Ceramic Serving Bowl', 'Kitchen Utensil Set', 'Everyday Water Bottle'] },
    { subcategory: 'lighting', titles: ['Simple Table Lamp'] },
    { subcategory: 'bedding-bath', titles: ['Cotton Hand Towel Set'] },
  ],
};

const basePrice: Record<string, number> = {
  smartphones: 7999, laptops: 24999, tablets: 9999, 'mobile-accessories': 499,
  outerwear: 1799, makeup: 399, skincare: 499, fragrances: 699, 'hair-care': 299,
  'body-care': 249, nails: 199, 'beauty-tools': 299, 'home-decor': 499, furniture: 2499,
  'kitchen-dining': 349, lighting: 999, 'bedding-bath': 499,
};

export function createDemoCandidates(imageByCategory: Record<MainCategory, string[]>): DemoCandidate[] {
  const result: DemoCandidate[] = [];
  let ordinal = 0;
  for (const [category, groups] of Object.entries(templates) as [MainCategory, DemoTemplate[]][]) {
    for (const group of groups) {
      group.titles.forEach((title, index) => {
        ordinal += 1;
        const sourceImages = imageByCategory[category];
        if (!sourceImages?.length) throw new Error(`No safe image source is available for curated ${category} products.`);
        const price = basePrice[group.subcategory] + ((ordinal * 137) % Math.max(200, Math.round(basePrice[group.subcategory] * 0.22)));
        const discounted = ordinal % 3 === 0;
        result.push({
          dummyId: 1_000_000 + ordinal,
          title,
          description: 'Illustrative demo catalogue item. Product specifications, materials, performance and retailer availability have not been verified.',
          category,
          subcategory: group.subcategory,
          sourceCategory: 'curated-demo',
          sourceProvider: 'nestro-demo',
          sourceProductId: `${category.toLowerCase().replace(/[^a-z]+/g, '-')}-${group.subcategory}-${String(index + 1).padStart(3, '0')}`,
          price,
          ...(discounted ? {
            originalPrice: Math.ceil(price * 1.15),
            promotion: { badge: 'Demo offer', label: 'Illustrative demo promotion' },
          } : {}),
          pricingMode: 'illustrative-demo',
          stock: 5 + ((ordinal * 7) % 26),
        });
      });
    }
  }
  return result;
}
