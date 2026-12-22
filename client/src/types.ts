export type Category = 'Electronics' | 'Fashion' | 'Beauty' | 'Home & Living';
export const SUBCATEGORIES: Record<Category, readonly string[]> = {
  Electronics: ['smartphones', 'laptops', 'tablets', 'mobile-accessories'],
  Fashion: ['shirts', 'dresses', 'footwear', 'bags', 'watches', 'jewellery', 'eyewear', 'outerwear'],
  Beauty: ['makeup', 'skincare', 'fragrances', 'hair-care', 'body-care', 'nails', 'beauty-tools'],
  'Home & Living': ['furniture', 'home-decor', 'kitchen-dining', 'lighting', 'bedding-bath'],
};
export type Product = {
  id: string; dummyId: number; title: string; description: string; category: Category; subcategory?: string;
  image: string; images: string[]; price: number; originalPrice?: number;
  promotion?: { badge?: string; label?: string; startsAt?: string; endsAt?: string };
  stock: number; rating: number | null;
};
export type ProductPage = { products: Product[]; total: number; page: number; limit: number; totalPages: number };
export type Customer = { name: string; phone: string; email: string; address: string; city: string; state: string; pinCode: string };
export type Order = { id: string; orderId: string; customer: Customer; items: { productId: string; title: string; image: string; quantity: number; unitPrice: number; lineTotal: number }[]; subtotal: number; total: number; status: string; createdAt: string };
const API = import.meta.env.VITE_API_URL || '';
async function readError(response: Response, fallback: string) {
  return (await response.json().catch(() => ({}))).message || fallback;
}
async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API}/api${path}`);
  if (!response.ok) throw new Error(await readError(response, 'Could not load Nestro right now.'));
  return response.json() as Promise<T>;
}
export const getProducts = (params = '') => request<Product[]>(`/products${params}`);
export async function getProductPage(params: URLSearchParams): Promise<ProductPage> {
  const response = await fetch(`${API}/api/products?${params.toString()}`);
  if (!response.ok) throw new Error(await readError(response, 'Could not load Nestro right now.'));
  const products = await response.json() as Product[];
  return {
    products,
    total: Number(response.headers.get('X-Total-Count') || products.length),
    page: Number(response.headers.get('X-Page') || params.get('page') || 1),
    limit: Number(response.headers.get('X-Page-Size') || params.get('limit') || products.length),
    totalPages: Number(response.headers.get('X-Total-Pages') || 1),
  };
}
export const getProduct = (id: string) => request<{ product: Product; related: Product[] }>(`/products/${encodeURIComponent(id)}`);
export async function createOrder(customer: Customer, items: { productId: string; quantity: number }[]): Promise<Order> {
  const response = await fetch(`${API}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customer, items }) });
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Could not place your order.');
  return response.json() as Promise<Order>;
}
export const getOrder = (orderId: string) => request<Order>(`/orders/${encodeURIComponent(orderId)}`);
