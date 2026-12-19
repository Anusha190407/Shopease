import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { getProducts, type Product } from './types';

export type CartLine = { product: Product; quantity: number };
export function boundedQuantity(quantity: number, stock: number) { return stock <= 0 ? 0 : Math.max(1, Math.min(stock, Math.floor(quantity))); }
type StoreValue = {
  cart: CartLine[]; wishlist: Product[]; notice: string;
  addToCart: (product: Product) => void; setQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void; clearCart: () => void;
  toggleWishlist: (product: Product) => void; isWishlisted: (productId: string) => boolean;
};
const StoreContext = createContext<StoreValue | null>(null);
function read<T>(key: string, fallback: T): T {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; }
  catch { return fallback; }
}
export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>(() => read('nestro-cart', []));
  const [wishlist, setWishlist] = useState<Product[]>(() => read('nestro-wishlist', []));
  const [notice, setNotice] = useState('');
  useEffect(() => { localStorage.setItem('nestro-cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('nestro-wishlist', JSON.stringify(wishlist)); }, [wishlist]);
  useEffect(() => {
    getProducts().then((latest) => {
      const byId = new Map(latest.map((product) => [product.id, product]));
      setCart((current) => current.map((line) => ({ ...line, product: byId.get(line.product.id) || { ...line.product, stock: 0 }, quantity: boundedQuantity(line.quantity, byId.get(line.product.id)?.stock ?? 0) })));
      setWishlist((current) => current.map((product) => byId.get(product.id) || product));
    }).catch(() => undefined);
  }, []);
  useEffect(() => { if (notice) { const timer = window.setTimeout(() => setNotice(''), 2600); return () => window.clearTimeout(timer); } }, [notice]);
  const value = useMemo<StoreValue>(() => ({
    cart, wishlist, notice,
    addToCart: (product) => {
      const line = cart.find((item) => item.product.id === product.id);
      if (line && line.quantity >= product.stock) { setNotice('That’s all the available stock.'); return; }
      if (product.stock < 1) { setNotice('This item is currently unavailable.'); return; }
      setNotice('Added to your bag.');
      setCart(line ? cart.map((item) => item.product.id === product.id ? { ...item, product, quantity: Math.min(item.quantity + 1, product.stock) } : item) : [...cart, { product, quantity: 1 }]);
    },
    setQuantity: (productId, quantity) => setCart((current) => current.map((line) => line.product.id === productId ? { ...line, quantity: boundedQuantity(quantity, line.product.stock) } : line)),
    removeFromCart: (productId) => setCart((current) => current.filter((line) => line.product.id !== productId)),
    clearCart: () => setCart([]),
    toggleWishlist: (product) => setWishlist((current) => current.some((item) => item.id === product.id) ? current.filter((item) => item.id !== product.id) : [...current, product]),
    isWishlisted: (productId) => wishlist.some((item) => item.id === productId),
  }), [cart, wishlist, notice]);
  return <StoreContext.Provider value={value}>{children}{notice && <div className="toast" role="status">{notice}</div>}</StoreContext.Provider>;
}
export function useStore() { const context = useContext(StoreContext); if (!context) throw new Error('useStore must be used within StoreProvider.'); return context; }
export function cartSubtotal(cart: CartLine[]) { return cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0); }
