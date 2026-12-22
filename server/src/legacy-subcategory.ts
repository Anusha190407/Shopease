export type LegacyProductClassification = { category: string; sourceCategory: string; title: string };

export function legacySubcategory(product: LegacyProductClassification): string | undefined {
  if (product.category === 'Electronics' && product.sourceCategory === 'smartphones') return 'smartphones';
  if (product.category === 'Fashion' && product.sourceCategory === 'mens-shirts') return 'shirts';
  if (product.category === 'Fashion' && product.sourceCategory === 'tops') return 'dresses';
  if (product.category === 'Beauty' && product.sourceCategory === 'fragrances') return 'fragrances';
  if (product.category === 'Beauty' && product.sourceCategory === 'beauty') {
    return /nail/i.test(product.title) ? 'nails' : 'makeup';
  }
  if (product.category === 'Home & Living' && product.sourceCategory === 'furniture') return 'furniture';
  if (product.category === 'Home & Living' && product.sourceCategory === 'home-decoration') {
    return /lamp/i.test(product.title) ? 'lighting' : 'home-decor';
  }
  return undefined;
}
