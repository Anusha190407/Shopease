import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Heart, Menu, Search, ShoppingBag, Sparkles, Trash2, Minus, Plus, Check } from 'lucide-react';
import { Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { createOrder, getOrder, getProduct, getProductPage, getProducts, SUBCATEGORIES, type Category, type Customer, type Order, type Product } from './types';
import { cartSubtotal, StoreProvider, useStore } from './store';

const categories: Category[] = ['Electronics', 'Fashion', 'Beauty', 'Home & Living'];
const categoryMeta: Record<Category, { count: string; icon: string; tone: string }> = {
  Electronics: { count: 'Everyday tech', icon: '◉', tone: 'electronics' },
  Fashion: { count: 'Made to move', icon: '✳', tone: 'fashion' },
  Beauty: { count: 'A little ritual', icon: '✿', tone: 'beauty' },
  'Home & Living': { count: 'Space to unwind', icon: '⌂', tone: 'home' },
};
const formatPrice = (price: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);
const formatSubcategory = (slug?: string) => slug ? slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ') : '';
function pickFeatured(items: Product[], count = 8): Product[] {
  const picked: Product[] = [];
  const used = new Set<string>();
  const buckets = categories.map((cat) => items.filter((item) => item.category === cat));
  for (let round = 0; picked.length < count && round < count; round++) {
    for (const bucket of buckets) {
      const candidate = bucket[round];
      if (candidate && !used.has(candidate.id) && picked.length < count) {
        picked.push(candidate);
        used.add(candidate.id);
      }
    }
  }
  return picked;
}

function Header() {
  const [query, setQuery] = useState(''); const [menuOpen, setMenuOpen] = useState(false); const navigate = useNavigate(); const { cart, wishlist } = useStore();
  function search(event: React.FormEvent) { event.preventDefault(); navigate(`/products${query.trim() ? `?search=${encodeURIComponent(query.trim())}` : ''}`); setMenuOpen(false); }
  const navLinks = <><Link to="/products" onClick={() => setMenuOpen(false)}>Shop all</Link>{categories.map((name) => <Link key={name} to={`/products?category=${encodeURIComponent(name)}`} onClick={() => setMenuOpen(false)}>{name}</Link>)}</>;
  return <><div className="announcement"><Sparkles size={13} /> A little something for your everyday <span>—</span> discover your next favourite</div><header className="topbar"><button className="icon-button mobile-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><Menu /></button><Link className="brand" to="/" aria-label="Nestro home"><span className="brand-mark">n</span> nestro<span className="brand-period">.</span></Link><nav className="main-nav">{navLinks}</nav><form className="header-search" onSubmit={search}><Search size={16} /><input aria-label="Search products" placeholder="Search finds…" value={query} onChange={(e) => setQuery(e.target.value)} /></form><div className="header-actions"><Link className="icon-button count-action" to="/wishlist" aria-label={`Wishlist, ${wishlist.length} items`}><Heart /><span className="bag-count">{wishlist.length}</span></Link><Link className="icon-button bag-trigger" to="/cart" aria-label={`Shopping bag, ${cart.reduce((sum, line) => sum + line.quantity, 0)} items`}><ShoppingBag /><span className="bag-count">{cart.reduce((sum, line) => sum + line.quantity, 0)}</span></Link></div></header>{menuOpen && <div className="mobile-panel"><form className="header-search" onSubmit={search}><Search size={16} /><input aria-label="Search products" placeholder="Search finds…" value={query} onChange={(e) => setQuery(e.target.value)} /></form><nav>{navLinks}</nav></div>}</>;
}
function Image({ product, className = '' }: { product: Product; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [product.image]);
  const fallback = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#f6f5f1"/><rect x="148" y="138" width="104" height="104" rx="18" fill="#e8e7e0"/><text x="200" y="205" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="48" fill="#52644f">n</text><text x="200" y="286" text-anchor="middle" font-family="sans-serif" font-size="13" letter-spacing="2" fill="#81847e">IMAGE UNAVAILABLE</text></svg>`)}`;
  return <img className={className} src={failed ? fallback : product.image} alt={product.title} onError={() => setFailed(true)} loading="lazy" />;
}
function ProductPrice({ product }: { product: Product }) {
  const hasDiscount = typeof product.originalPrice === 'number' && product.originalPrice > product.price;
  const discount = hasDiscount ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100) : 0;
  const promotion = product.promotion?.badge || product.promotion?.label;
  return <div className="product-price">
    <div className="product-price-line"><strong>{formatPrice(product.price)}</strong>
      {hasDiscount && <><del>{formatPrice(product.originalPrice!)}</del><span className="discount-percent">{discount}% off</span></>}
    </div>
    {promotion && <span className="promotion-label">{promotion}</span>}
  </div>;
}
function ProductCard({ product }: { product: Product }) {
  const { toggleWishlist, isWishlisted } = useStore();
  const saved = isWishlisted(product.id);
  const subLabel = formatSubcategory(product.subcategory);
  return <article className="product-card">
    <div className="product-photo">
      <Link className="product-image-link" to={`/products/${product.id}`} aria-label={`View ${product.title}`}><Image product={product} /></Link>
      <span className="product-category">{subLabel || product.category}</span>
      <button className={`quick-heart ${saved ? 'saved' : ''}`} aria-label={saved ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`} onClick={() => toggleWishlist(product)}><Heart size={16} fill={saved ? 'currentColor' : 'none'} /></button>
    </div>
    <div className="product-card-info">
      <span className="product-card-category-text">{product.category}</span>
      <Link className="product-name-link" to={`/products/${product.id}`}><h3>{product.title}</h3></Link>
      <div className="product-card-footer">
        <ProductPrice product={product} />
        <span className={`card-stock ${product.stock > 0 ? (product.stock <= 5 ? 'low' : 'in') : 'out'}`}>{product.stock > 0 ? (product.stock <= 5 ? `${product.stock} left` : 'In stock') : 'Sold out'}</span>
      </div>
    </div>
  </article>;
}
function LoadingState() { return <div className="loading-products"><div className="loading-orbit" /><span>Finding the good things…</span></div>; }
function Home() {
  const [products, setProducts] = useState<Product[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { getProducts().then(setProducts).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  return <><section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> THE GOOD FINDS EDITION</div><h1>Good things,<br /><em>found here.</em></h1><p>A considered collection for your everyday. Pieces you’ll love, picked with you in mind.</p><Link className="button-primary" to="/products">Explore the collection <ArrowRight size={17} /></Link><div className="hero-footnote"><span className="tiny-star">✳</span> Thoughtful picks. Everyday prices.</div></div><div className="hero-art" role="img" aria-label="Carefully arranged home and lifestyle essentials"><div className="hero-art-label"><span>THE NESTRO EDIT</span><span>01 / 04</span></div><div className="sun-disc" /><div className="art-card art-card-back"><div className="art-device"><div className="device-screen" /></div></div><div className="art-card art-card-front"><div className="ceramic-vase"><div className="vase-neck" /></div><div className="stem stem-one" /><div className="stem stem-two" /><div className="leaf leaf-one" /><div className="leaf leaf-two" /><div className="leaf leaf-three" /></div><div className="hero-stamp">N<br /><span>°</span></div><div className="art-caption"><span>Made for the moments in between</span><span>↗</span></div></div><div className="hero-index"><span>SCROLL TO EXPLORE</span><ArrowDown size={15} /></div></section><section className="trust-strip"><div><span className="trust-icon">✳</span> Curated for everyday</div><span className="trust-divider" /><div><span className="trust-icon">♡</span> Loved by our community</div><span className="trust-divider" /><div><span className="trust-icon">↗</span> Easy, thoughtful shopping</div></section><section className="category-section section-wrap" id="categories"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> THE COLLECTION</div><h2>A little of <em>everything.</em></h2></div><Link className="text-link" to="/products">Browse all <ArrowRight size={16} /></Link></div><div className="category-grid">{categories.map((category, i) => <Link to={`/products?category=${encodeURIComponent(category)}`} key={category} className={`category-card ${categoryMeta[category].tone}`}><div className="category-top"><span className="category-number">0{i + 1} / 04</span><span className="category-arrow"><ArrowRight size={17} /></span></div><div className="category-art"><span>{categoryMeta[category].icon}</span></div><div className="category-info"><div><h3>{category}</h3><p>{categoryMeta[category].count}</p></div><span className="category-link">Explore <ArrowRight size={14} /></span></div></Link>)}</div></section><section className="featured-section" id="featured"><div className="section-wrap"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> HANDPICKED FOR YOU</div><h2>Good finds, <em>on repeat.</em></h2></div><Link className="text-link" to="/products">View all products <ArrowRight size={16} /></Link></div>{loading ? <LoadingState /> : error ? <div className="inline-error">{error}</div> : <div className="product-grid">{pickFeatured(products, 8).map((product) => <ProductCard key={product.id} product={product} />)}</div>}</div></section></>;
}
function Catalogue() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const category = searchParams.get('category') || '';
  const subcategory = searchParams.get('subcategory') || '';
  const search = searchParams.get('search') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || '';
  const page = Number(searchParams.get('page') || 1);
  const limit = Number(searchParams.get('limit') || 12);
  const [searchDraft, setSearchDraft] = useState(search);
  const [minPriceDraft, setMinPriceDraft] = useState(minPrice);
  const [maxPriceDraft, setMaxPriceDraft] = useState(maxPrice);

  useEffect(() => {
    setSearchDraft(search);
    setMinPriceDraft(minPrice);
    setMaxPriceDraft(maxPrice);
  }, [search, minPrice, maxPrice]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const query = new URLSearchParams();
    if (category) query.set('category', category);
    if (subcategory) query.set('subcategory', subcategory);
    if (search) query.set('search', search);
    if (minPrice) query.set('minPrice', minPrice);
    if (maxPrice) query.set('maxPrice', maxPrice);
    if (sort) query.set('sort', sort);
    query.set('page', String(page));
    query.set('limit', String(limit));
    getProductPage(query).then((result) => {
      if (!active) return;
      setProducts(result.products);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    }).catch((reason: Error) => {
      if (active) {
        setProducts([]);
        setTotal(0);
        setTotalPages(0);
        setError(reason.message);
      }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category, subcategory, search, minPrice, maxPrice, sort, page, limit, retry]);

  const update = (key: string, value: string, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    value ? next.set(key, value) : next.delete(key);
    if (resetPage && key !== 'page') next.set('page', '1');
    if (key === 'category') next.delete('subcategory');
    setSearchParams(next);
  };
  const applyFilters = (event: React.FormEvent) => {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of [['search', searchDraft], ['minPrice', minPriceDraft], ['maxPrice', maxPriceDraft]]) {
      value.trim() ? next.set(key, value.trim()) : next.delete(key);
    }
    next.set('page', '1');
    setSearchParams(next);
  };
  const selectedCategory = categories.find((item) => item === category);
  const availableSubcategories = selectedCategory
    ? SUBCATEGORIES[selectedCategory].map((item) => ({ category: selectedCategory, item }))
    : categories.flatMap((name) => SUBCATEGORIES[name].map((item) => ({ category: name, item })));

  return <main className="catalogue-page section-wrap">
    <div className="eyebrow"><span className="eyebrow-line" /> THE NESTRO COLLECTION</div>
    <div className="catalogue-title">
      <div><h1>{category || 'Shop all'}{search && <span className="search-title"> for "{search}"</span>}</h1><p>Thoughtful finds for the everyday.</p></div>
      <span className="result-count" aria-live="polite">{loading ? 'Finding products...' : `${total} ${total === 1 ? 'find' : 'finds'}`}</span>
    </div>
    <form className="catalogue-filter-panel" onSubmit={applyFilters}>
      <label className="catalogue-search"><Search size={17} /><input aria-label="Search products" placeholder="Search the collection" value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} /><button type="submit">Search</button></label>
      <div className="filter-chips" aria-label="Product categories">
        <button type="button" className={!category ? 'active' : ''} aria-pressed={!category} onClick={() => update('category', '')}>All</button>
        {categories.map((item) => <button type="button" key={item} className={category === item ? 'active' : ''} aria-pressed={category === item} onClick={() => update('category', category === item ? '' : item)}>{item}</button>)}
      </div>
      <div className="catalogue-filter-row">
        <label className="catalogue-select-field"><span>Subcategory</span><select aria-label="Filter by subcategory" value={subcategory} onChange={(event) => update('subcategory', event.target.value)}><option value="">All subcategories</option>{availableSubcategories.map(({ category: itemCategory, item }) => <option key={`${itemCategory}-${item}`} value={item}>{category ? formatSubcategory(item) : `${itemCategory} / ${formatSubcategory(item)}`}</option>)}</select></label>
        <div className="catalogue-price-filter"><span>Price range (INR)</span><div><input aria-label="Minimum price" type="number" min="0" step="1" inputMode="numeric" placeholder="Min" value={minPriceDraft} onChange={(event) => setMinPriceDraft(event.target.value)} /><span>to</span><input aria-label="Maximum price" type="number" min="0" step="1" inputMode="numeric" placeholder="Max" value={maxPriceDraft} onChange={(event) => setMaxPriceDraft(event.target.value)} /><button type="submit">Apply</button></div></div>
        <label className="catalogue-select-field"><span>Sort by</span><select aria-label="Sort products" value={sort} onChange={(event) => update('sort', event.target.value)}><option value="">Featured</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
        <label className="catalogue-select-field catalogue-page-size"><span>Show</span><select aria-label="Products per page" value={limit} onChange={(event) => { const next = new URLSearchParams(searchParams); next.set('limit', event.target.value); next.set('page', '1'); setSearchParams(next); }}><option value={12}>12 per page</option><option value={24}>24 per page</option><option value={48}>48 per page</option></select></label>
      </div>
    </form>
    {loading ? <LoadingState /> : error ? <div className="empty-state" role="alert"><h2>We couldn't load the collection.</h2><p>{error}</p><button className="button-primary" onClick={() => setRetry((value) => value + 1)}>Try again <ArrowRight size={16} /></button></div> : products.length ? <>
      <div className="product-grid catalogue-grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      {totalPages > 1 && <nav className="catalogue-pagination" aria-label="Product pages"><button type="button" disabled={page <= 1} onClick={() => update('page', String(page - 1), false)}><ChevronLeft size={16} /> Previous</button><span>Page {page} of {totalPages}</span><button type="button" disabled={page >= totalPages} onClick={() => update('page', String(page + 1), false)}>Next <ChevronRight size={16} /></button></nav>}
    </> : <div className="empty-state"><h2>No finds just yet.</h2><p>Try another search or adjust your category and price filters.</p><button className="button-primary" onClick={() => { setSearchDraft(''); setMinPriceDraft(''); setMaxPriceDraft(''); setSearchParams(new URLSearchParams({ page: '1', limit: String(limit) })); }}>Clear filters <ArrowRight size={16} /></button></div>}
  </main>;
}
function ProductDetail() {
  const { id = '' } = useParams(); const [data, setData] = useState<{ product: Product; related: Product[] } | null>(null); const [error, setError] = useState(''); const { addToCart, toggleWishlist, isWishlisted } = useStore();
  useEffect(() => { setData(null); getProduct(id).then(setData).catch((e) => setError(e.message)); }, [id]);
  if (error) return <main className="empty-state detail-error"><h2>We couldn’t find that product.</h2><p>{error}</p><Link className="text-link" to="/products">Back to the collection <ArrowRight size={16} /></Link></main>;
  if (!data) return <LoadingState />;
  const { product, related } = data;
  const saved = isWishlisted(product.id);
  return <main className="detail-page section-wrap"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><Link to={`/products?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>{product.subcategory && <><span>/</span><Link to={`/products?category=${encodeURIComponent(product.category)}&subcategory=${encodeURIComponent(product.subcategory)}`}>{formatSubcategory(product.subcategory)}</Link></>}<span>/</span><span>{product.title}</span></div><section className="detail-layout"><div className="detail-photo"><Image product={product} /></div><div className="detail-copy"><div className="eyebrow"><span className="eyebrow-line" /> {product.category.toUpperCase()}{product.subcategory ? ` / ${formatSubcategory(product.subcategory).toUpperCase()}` : ''}</div><h1>{product.title}</h1><div className="detail-price"><ProductPrice product={product} /></div><p className="detail-description">{product.description}</p><div className="stock-line"><span className={product.stock ? 'stock-dot' : 'stock-dot sold'} />{product.stock ? `In stock · ${product.stock} available` : 'Currently unavailable'}</div><div className="detail-actions"><button className="button-primary" disabled={!product.stock} onClick={() => addToCart(product)}>Add to bag <ShoppingBag size={16} /></button><button className={`wishlist-button ${saved ? 'saved' : ''}`} aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'} onClick={() => toggleWishlist(product)}><Heart size={18} fill={saved ? 'currentColor' : 'none'} /></button></div></div></section>{related.length > 0 && <section className="related-products"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> KEEP EXPLORING</div><h2>More from <em>{product.category}.</em></h2></div></div><div className="product-grid">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>}</main>;
}

function CartPage() {
  const { cart, setQuantity, removeFromCart } = useStore(); const subtotal = cartSubtotal(cart); const unavailable = cart.some(({ product, quantity }) => product.stock < 1 || quantity > product.stock);
  if (!cart.length) return <main className="empty-state"><div className="empty-bag-icon"><ShoppingBag /></div><h2>Your bag is taking a breather.</h2><p>There’s nothing in your bag yet. Find something you love.</p><Link className="button-primary" to="/products">Explore the collection <ArrowRight size={16} /></Link></main>;
  return <main className="cart-page section-wrap"><div className="eyebrow"><span className="eyebrow-line" /> YOUR NESTRO BAG</div><h1>Your finds, <em>together.</em></h1>{unavailable && <p className="stock-warning" role="status">A saved item is no longer available. Remove it from your bag to continue.</p>}<div className="cart-layout"><section className="cart-lines">{cart.map(({ product, quantity }) => <article className="cart-line" key={product.id}><Link to={`/products/${product.id}`} className="cart-thumb"><Image product={product} /></Link><div className="cart-line-copy"><Link to={`/products/${product.id}`}><h2>{product.title}</h2></Link><p>{product.category}{product.stock < 1 ? ' · Unavailable' : ''}</p><div className="quantity-control"><button aria-label={`Decrease ${product.title} quantity`} disabled={quantity <= 1 || product.stock < 1} onClick={() => setQuantity(product.id, quantity - 1)}><Minus size={13} /></button><span>{product.stock < 1 ? '—' : quantity}</span><button aria-label={`Increase ${product.title} quantity`} disabled={quantity >= product.stock} onClick={() => setQuantity(product.id, quantity + 1)}><Plus size={13} /></button></div></div><div className="cart-line-end"><strong>{formatPrice(product.price * quantity)}</strong><button className="remove-button" onClick={() => removeFromCart(product.id)} aria-label={`Remove ${product.title} from bag`}><Trash2 size={15} /><span>Remove</span></button></div></article>)}</section><aside className="order-summary"><h2>Order summary</h2><div><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div><div><span>Delivery</span><span>Free</span></div><div className="summary-total"><span>Total</span><strong>{formatPrice(subtotal)}</strong></div><p>Final order amount is confirmed at checkout.</p>{unavailable ? <button className="button-primary checkout-link disabled-checkout" disabled>Remove unavailable items to continue</button> : <Link className="button-primary checkout-link" to="/checkout">Continue to checkout <ArrowRight size={16} /></Link>}<Link className="continue-link" to="/products">Continue shopping</Link></aside></div></main>;
}

function WishlistPage() {
  const { wishlist } = useStore();
  return <main className="wishlist-page section-wrap"><div className="eyebrow"><span className="eyebrow-line" /> YOUR SAVED FINDS</div><div className="section-heading wishlist-heading"><div><h1>Keep the good <em>ones close.</em></h1><p>{wishlist.length} {wishlist.length === 1 ? 'saved find' : 'saved finds'}</p></div></div>{wishlist.length ? <div className="product-grid">{wishlist.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <div className="empty-state"><div className="empty-bag-icon"><Heart /></div><h2>A little room for something lovely.</h2><p>Save the finds you love, and they’ll be waiting here.</p><Link className="button-primary" to="/products">Browse the collection <ArrowRight size={16} /></Link></div>}</main>;
}

const emptyCustomer: Customer = { name: '', phone: '', email: '', address: '', city: '', state: '', pinCode: '' };
function CheckoutPage() {
  const { cart, clearCart } = useStore(); const navigate = useNavigate(); const [customer, setCustomer] = useState<Customer>(emptyCustomer); const [error, setError] = useState(''); const [submitting, setSubmitting] = useState(false);
  const subtotal = cartSubtotal(cart);
  const update = (key: keyof Customer, value: string) => setCustomer((current) => ({ ...current, [key]: value }));
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    if (!cart.length) { setError('Your bag is empty. Add a product before checking out.'); return; }
    if (customer.name.trim().length < 2 || !customer.phone.trim() || !customer.email.trim() || !customer.address.trim() || !customer.city.trim() || !customer.state.trim() || !customer.pinCode.trim()) { setError('Please complete every delivery field.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) || !/^\+?[\d\s()-]{7,20}$/.test(customer.phone) || !/^\d{6}$/.test(customer.pinCode)) { setError('Check your email, phone number, and six-digit PIN code.'); return; }
    setSubmitting(true);
    try {
      const order = await createOrder(customer, cart.map(({ product, quantity }) => ({ productId: product.id, quantity })));
      clearCart(); navigate(`/orders/${order.orderId}`, { state: { order } });
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to place your order. Please try again.'); }
    finally { setSubmitting(false); }
  }
  if (!cart.length) return <main className="empty-state"><h2>Your bag is empty.</h2><p>Add a few finds before checking out.</p><Link className="button-primary" to="/products">Browse products <ArrowRight size={16} /></Link></main>;
  if (cart.some(({ product, quantity }) => product.stock < 1 || quantity > product.stock)) return <main className="empty-state"><h2>Please update your bag.</h2><p>An item is no longer available in its saved quantity.</p><Link className="button-primary" to="/cart">Review your bag <ArrowRight size={16} /></Link></main>;
  const field = (key: keyof Customer, label: string, type = 'text', props: Record<string, string> = {}) => <label className="form-field" key={key}><span>{label}</span><input required type={type} value={customer[key]} onChange={(e) => update(key, e.target.value)} autoComplete={key === 'pinCode' ? 'postal-code' : key} {...props} /></label>;
  return <main className="checkout-page section-wrap"><div className="eyebrow"><span className="eyebrow-line" /> JUST A FEW DETAILS</div><h1>Let’s get your finds <em>to you.</em></h1><div className="checkout-layout"><form className="checkout-form" onSubmit={submit} noValidate><h2>Delivery details</h2><p>Tell us where to send your order.</p><div className="form-grid">{field('name', 'Customer name', 'text', { autoComplete: 'name', minLength: '2' })}{field('phone', 'Phone number', 'tel', { autoComplete: 'tel', pattern: '\\+?[0-9\\s()\\-]{7,20}' })}{field('email', 'Email address', 'email', { autoComplete: 'email' })}<label className="form-field full-field"><span>Delivery address</span><textarea required value={customer.address} onChange={(e) => update('address', e.target.value)} autoComplete="street-address" rows={3} /></label>{field('city', 'City', 'text', { autoComplete: 'address-level2' })}{field('state', 'State', 'text', { autoComplete: 'address-level1' })}{field('pinCode', 'PIN code', 'text', { autoComplete: 'postal-code', inputMode: 'numeric', pattern: '[0-9]{6}', maxLength: '6' })}</div><div className="mock-payment-note"><Check size={15} /><span>Local checkout · no payment is collected</span></div>{error && <p className="form-error" role="alert">{error}</p>}<button className="button-primary submit-order" type="submit" disabled={submitting}>{submitting ? 'Placing your order…' : 'Place order'} {!submitting && <ArrowRight size={16} />}</button></form><aside className="order-summary checkout-summary"><h2>Your order</h2>{cart.map(({ product, quantity }) => <div className="checkout-item" key={product.id}><div><strong>{product.title}</strong><small>Qty {quantity}</small></div><strong>{formatPrice(product.price * quantity)}</strong></div>)}<div className="summary-total"><span>Total</span><strong>{formatPrice(subtotal)}</strong></div><p>Prices shown in INR. No payment is collected.</p></aside></div></main>;
}

function OrderConfirmation() {
  const { orderId = '' } = useParams(); const location = useLocation();
  const stateOrder = (location.state as { order?: Order } | null)?.order;
  const [order, setOrder] = useState<Order | null>(stateOrder?.orderId === orderId ? stateOrder : null); const [error, setError] = useState('');
  useEffect(() => { if (stateOrder?.orderId === orderId) return; getOrder(orderId).then(setOrder).catch((e) => setError(e.message)); }, [orderId]);
  if (error) return <main className="empty-state"><h2>We couldn’t find this order.</h2><p>{error}</p><Link className="button-primary" to="/products">Continue shopping <ArrowRight size={16} /></Link></main>;
  if (!order) return <LoadingState />;
  return <main className="confirmation-page section-wrap"><div className="confirmation-mark"><Check size={26} /></div><div className="eyebrow"><span className="eyebrow-line" /> ORDER CONFIRMED</div><h1>Good things are <em>on their way.</em></h1><p className="confirmation-lede">Thanks, {order.customer.name}. We’ve saved your order details.</p><section className="confirmation-card"><div className="confirmation-order-id"><span>ORDER ID</span><strong>{order.orderId}</strong><span className="confirmed-pill">Confirmed</span></div><div className="confirmation-items">{order.items.map((item) => <div className="confirmation-item" key={item.productId}><div><strong>{item.title}</strong><span>Qty {item.quantity} × {formatPrice(item.unitPrice)}</span></div><strong>{formatPrice(item.lineTotal)}</strong></div>)}</div><div className="confirmation-total"><span>Total</span><strong>{formatPrice(order.total)}</strong></div><div className="delivery-details"><h2>Delivery details</h2><p>{order.customer.name}<br />{order.customer.address}<br />{order.customer.city}, {order.customer.state} {order.customer.pinCode}<br />{order.customer.phone} · {order.customer.email}</p></div></section><Link className="button-primary" to="/products">Keep exploring <ArrowRight size={16} /></Link></main>;
}
function NotFound() { return <main className="empty-state"><div className="eyebrow"><span className="eyebrow-line" /> NESTRO</div><h2>We couldn’t find that page.</h2><p>Try the collection and find your next favourite.</p><Link className="button-primary" to="/products">Continue shopping <ArrowRight size={16} /></Link></main>; }
function App() { return <StoreProvider><div className="site-shell"><Header /><Routes><Route path="/" element={<Home />} /><Route path="/products" element={<Catalogue />} /><Route path="/products/:id" element={<ProductDetail />} /><Route path="/wishlist" element={<WishlistPage />} /><Route path="/cart" element={<CartPage />} /><Route path="/checkout" element={<CheckoutPage />} /><Route path="/orders/:orderId" element={<OrderConfirmation />} /><Route path="*" element={<NotFound />} /></Routes><footer><div className="footer-brand"><Link className="brand" to="/"><span className="brand-mark">n</span> nestro<span className="brand-period">.</span></Link><p>Good things, found here.</p></div><div className="footer-note">Thoughtful finds for everyday living <span>© 2026 Nestro</span></div></footer></div></StoreProvider>; }
export default App;
