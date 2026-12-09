"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, ShoppingBag, Plus, Check, Package, Search, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { productName, productPrice, selectableOptions, photo, flattenCategories, shopApi, type Product, type Category } from "@/lib/shopizer";
import { useShop } from "@/components/shop-provider";
import { StoreHeader, StoreFooter, ProductImage } from "@/components/storefront";

const PAGE_SIZE = 12;
export default function HomePage() {
  const { addItem, busy, ready, currency, error: shopError, refreshSettings } = useShop();
  const [category, setCategory] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [added, setAdded] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    shopApi<{ categories: Category[] }>("category?count=100&filter=visible", { signal: controller.signal }).then((data) => { setCategories(flattenCategories(data.categories)); setCategoryError(""); }).catch((e) => { if (!controller.signal.aborted) setCategoryError(e.message); });
    return () => controller.abort();
  }, [reload]);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ count: String(PAGE_SIZE), page: String(page) });
    if (category !== null) params.set("category", String(category));
    if (query) params.set("name", query);
    async function load() {
      setLoading(true); setError("");
      await shopApi<{ products: Product[]; totalPages: number; recordsTotal: number; recordsFiltered: number }>(`products?${params}`, { signal: controller.signal }).then((data) => {
      setProducts(data.products); setPages(data.totalPages); setTotal(data.recordsFiltered > 0 ? data.recordsFiltered : data.recordsTotal);
      }).catch((e) => { if (!controller.signal.aborted) { setProducts([]); setError(e.message); } }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }
    void load();
    return () => controller.abort();
  }, [category, query, page, reload]);
  useEffect(() => { if (!added) return; const timer = setTimeout(() => setAdded(null), 1800); return () => clearTimeout(timer); }, [added]);
  async function add(p: Product) { try { await addItem(p.sku, p.quantityOrderMinimum || 1); setAdded(p.sku); } catch { /* provider displays the failure */ } }
  function submitSearch(e: FormEvent) { e.preventDefault(); setPage(0); setQuery(search.trim()); }
  function retry() { setReload((n) => n + 1); void refreshSettings().catch(() => {}); }
  return <div className="store"><StoreHeader /><main>
    <section className="store-hero"><div className="hero-copy"><span className="eyebrow">THOUGHTFUL THINGS, EVERYDAY.</span><h1>일상에 더하는<br />기분 좋은 온도.</h1><p>매일 손이 가는 물건, 오래 곁에 두고 싶은 취향.<br />당신의 일상을 위한 작은 것들을 만나보세요.</p><a className="shop-link" href="#collection">컬렉션 둘러보기 <ArrowRight size={17} /></a><span className="hero-edition">THE EVERYDAY COLLECTION — VOL. 01</span></div><div className="hero-photo" style={{ backgroundImage: `url(${photo("photo-1600210492486-724fe5c67fb0", 1500)})` }} role="img" aria-label="자연광이 드는 따뜻한 거실"><span>Less, but better.<br /><small>당신만의 공간, 당신만의 속도.</small></span><span className="photo-index">01 / ONDO</span></div></section>
    <section className="collection" id="collection"><div className="collection-heading"><div><span className="eyebrow">THE EVERYDAY EDIT</span><h2>매일의 좋은 물건</h2></div><span className="collection-note">덜어낼수록, 더 좋아지는 일상.</span></div>
      <div className="collection-toolbar"><div className="category-tabs" aria-label="상품 카테고리"><button className={category === null ? "active" : ""} onClick={() => { setCategory(null); setPage(0); }} aria-pressed={category === null}>전체</button>{categories.map((c) => <button key={c.id} className={category === c.id ? "active" : ""} onClick={() => { setCategory(c.id); setPage(0); }} aria-pressed={category === c.id}>{c.description?.name || c.code}</button>)}</div><form className="store-search" role="search" onSubmit={submitSearch}><Search size={16} /><input aria-label="상품 검색" placeholder="어떤 물건을 찾으세요?" value={search} onChange={(e) => setSearch(e.target.value)} /><button aria-label="검색" type="submit"><ArrowRight size={16} /></button></form></div>
      <div className="collection-count"><span>{loading ? "상품을 불러오고 있어요" : `${total}개의 상품`}</span><span>{currency && `가격 통화 · ${currency}`}</span></div>
      {categoryError && <div className="store-inline-alert" role="alert">카테고리를 불러오지 못했어요. <button onClick={retry}>다시 시도</button></div>}
      {shopError && <div className="store-inline-alert" role="alert">{shopError}<button onClick={retry}>다시 시도</button></div>}
      {loading ? <div className="product-grid" aria-busy="true" aria-label="상품을 불러오는 중">{Array.from({ length: 6 }, (_, i) => <div className="product-skeleton" key={i}><div /><span /><span /></div>)}</div> : error ? <div className="collection-empty" role="alert"><RefreshCw size={32} strokeWidth={1} /><h3>상품을 불러오지 못했어요.</h3><p>{error}</p><button className="order-outline" onClick={retry}>다시 불러오기 <ArrowRight size={15} /></button></div> : !products.length ? <div className="collection-empty"><Package size={38} strokeWidth={1} /><span className="eyebrow">GOOD THINGS TAKE TIME</span><h3>{query || category !== null ? "찾으시는 상품이 없어요." : "새로운 물건을 준비하고 있어요."}</h3><p>{query || category !== null ? "다른 검색어나 카테고리로 둘러보세요." : "곧 일상을 채울 좋은 물건들로 찾아올게요."}</p><button className="order-outline" onClick={() => { setSearch(""); setQuery(""); setCategory(null); setPage(0); retry(); }}>{query || category !== null ? "전체 상품 보기" : "새로고침"} <ArrowRight size={15} /></button></div> : <div className="product-grid">{products.map((p) => {
        const unavailable = p.available === false || p.canBePurchased === false;
        const options = !unavailable && selectableOptions(p).length > 0;
        return <article className="product" key={p.id}><div className="product-image"><Link href={`/product/${p.id}`} aria-label={`${productName(p)} 자세히 보기`}><ProductImage image={p.image} alt={productName(p)} /></Link>{(unavailable || p.discounted) && <span className="product-label">{unavailable ? "SOLD OUT" : "SALE"}</span>}{options ? <Link className="product-option-link" href={`/product/${p.id}`} aria-label={`${productName(p)} 옵션 확인`}><ArrowUpRight size={18} /></Link> : <button disabled={busy || !ready || unavailable} onClick={() => { void add(p); }} aria-label={`${productName(p)} 장바구니 담기`} className={added === p.sku ? "added" : ""}>{added === p.sku ? <Check size={19} /> : <Plus size={20} />}</button>}</div><div className="product-meta"><h3><Link href={`/product/${p.id}`}>{productName(p)}</Link></h3><span>{p.categories?.[0]?.description?.name}</span></div><p className="product-color">{p.sku}</p><p className="product-price">{productPrice(p, currency)}{p.discounted && p.originalPrice && <del>{p.originalPrice}</del>}</p></article>;
      })}</div>}
      {pages > 1 && <nav className="store-pagination" aria-label="상품 페이지"><button disabled={loading || page === 0} onClick={() => setPage((n) => n - 1)} aria-label="이전 페이지"><ChevronLeft size={17} /></button><span>{page + 1} / {pages}</span><button disabled={loading || page + 1 >= pages} onClick={() => setPage((n) => n + 1)} aria-label="다음 페이지"><ChevronRight size={17} /></button></nav>}
    </section>
    <section className="store-story" id="story"><span className="eyebrow">OUR POINT OF VIEW</span><h2>좋은 물건은, 일상에 조용히 스며듭니다.</h2><p>유행보다 오래가는 디자인, 꾸밈보다 편안한 쓰임.<br />온도는 매일의 순간을 조금 더 다정하게 만드는 물건을 고릅니다.</p><span className="story-sign">ondo.</span></section><div className="store-benefits"><span><Package size={20} />매일을 위한 큐레이션</span><span><ShoppingBag size={20} />오래 곁에 둘 좋은 물건</span><span><ArrowUpRight size={20} />당신만의 취향과 일상</span></div>
  </main><StoreFooter /><span className="sr-only" role="status">{added ? "장바구니에 상품을 담았습니다." : ""}</span></div>;
}
