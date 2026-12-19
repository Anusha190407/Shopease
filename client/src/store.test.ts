import { describe, expect, it } from 'vitest';
import { boundedQuantity, cartSubtotal, type CartLine } from './store';
import type { Product } from './types';

const product = (id: string, price: number, stock: number): Product => ({ id, dummyId: 1, title: id, description: '', category: 'Fashion', image: '', images: [], price, stock, rating: 4.5 });

describe('cart calculations', () => {
  it('adds each line using its current quantity', () => {
    const lines: CartLine[] = [{ product: product('top', 1200, 4), quantity: 2 }, { product: product('bag', 2500, 4), quantity: 1 }];
    expect(cartSubtotal(lines)).toBe(4900);
  });
  it('clamps quantities between one and the available stock', () => {
    expect(boundedQuantity(4, 3)).toBe(3);
    expect(boundedQuantity(0, 3)).toBe(1);
    expect(boundedQuantity(2.7, 5)).toBe(2);
  });
});
