export type Category = 'Electronics' | 'Fashion' | 'Beauty' | 'Home & Living';
export type Product = { id: string; dummyId: number; title: string; description: string; category: Category; image: string; images: string[]; price: number; stock: number; rating: number };
export type Customer = { name: string; phone: string; email: string; address: string; city: string; state: string; pinCode: string };
export type Order = { id: string; orderId: string; customer: Customer; items: { productId: string; title: string; image: string; quantity: number; unitPrice: number; lineTotal: number }[]; subtotal: number; total: number; status: string; createdAt: string };
const API = import.meta.env.VITE_API_URL || '';
async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API}/api${path}`);
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Could not load Nestro right now.');
  return response.json() as Promise<T>;
}
export const getProducts = (params = '') => request<Product[]>(`/products${params}`);
export const getProduct = (id: string) => request<{ product: Product; related: Product[] }>(`/products/${encodeURIComponent(id)}`);
export async function createOrder(customer: Customer, items: { productId: string; quantity: number }[]): Promise<Order> {
  const response = await fetch(`${API}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customer, items }) });
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Could not place your order.');
  return response.json() as Promise<Order>;
}
export const getOrder = (orderId: string) => request<Order>(`/orders/${encodeURIComponent(orderId)}`);
