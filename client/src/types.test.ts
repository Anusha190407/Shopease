import { afterEach, describe, expect, it, vi } from 'vitest';
import { getProductPage, SUBCATEGORIES, type Product } from './types';

const product: Product = {
  id: 'demo-product', dummyId: 100001, title: 'Demo face cream', description: 'Demo catalogue item.',
  category: 'Beauty', subcategory: 'skincare', image: 'https://cdn.example.test/cream.jpg', images: [],
  price: 800, originalPrice: 1000, promotion: { badge: 'Demo offer' }, stock: 4, rating: null,
};

afterEach(() => vi.unstubAllGlobals());

describe('product catalogue API adapter', () => {
  it('returns the product array and pagination metadata from backend headers', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify([product]), {
      status: 200,
      headers: {
        'content-type': 'application/json',
        'x-total-count': '37',
        'x-page': '2',
        'x-page-size': '12',
        'x-total-pages': '4',
      },
    }));
    vi.stubGlobal('fetch', fetchMock);
    const query = new URLSearchParams({ category: 'Beauty', subcategory: 'skincare', minPrice: '500', sort: 'price-asc', page: '2', limit: '12' });
    const result = await getProductPage(query);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/api/products?category=Beauty&subcategory=skincare'));
    expect(result).toEqual({ products: [product], total: 37, page: 2, limit: 12, totalPages: 4 });
  });

  it('keeps client subcategories aligned with the backend schema', () => {
    expect(SUBCATEGORIES.Electronics).not.toContain('wearables');
    expect(SUBCATEGORIES.Fashion).not.toContain('tops');
    expect(Object.keys(SUBCATEGORIES)).toEqual(['Electronics', 'Fashion', 'Beauty', 'Home & Living']);
  });
});
