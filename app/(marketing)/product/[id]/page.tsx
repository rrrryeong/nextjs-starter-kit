"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Package, ShoppingBag } from "lucide-react";
import { useShop } from "@/components/shop-provider";
import { ProductImage, Quantity, StoreFooter, StoreHeader } from "@/components/storefront";
import { ProductReviews } from "@/components/product-reviews";
import { shopApi, productName, productPrice, selectableOptions, optionName, type Product } from "@/lib/shopizer";

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { currency, busy, ready, addItem, error: cartError } = useShop();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const [selection, setSelection] = useState<Record<number, number>>({});
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError("");
      await shopApi<Product>(`product/${encodeURIComponent(id)}`, { signal: controller.signal }).then((p) => {
        setProduct(p); setQuantity(p.quantityOrderMinimum || 1); setImageIndex(0);
        setSelection(Object.fromEntries(selectableOptions(p).flatMap((option) => {
          const value = option.optionValues?.find((v) => v.defaultValue);
          return value ? [[option.id, value.id]] : [];
        })));
      }).catch((e) => { if (!controller.signal.aborted) setError(e.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }
    void load(); return () => controller.abort();
  }, [id, reload]);
  useEffect(() => { if (!added) return; const timer = setTimeout(() => setAdded(false), 2000); return () => clearTimeout(timer); }, [added]);
  const images = product?.images?.length ? product.images : product?.image ? [product.image] : [];
  const unavailable = product?.available === false || product?.canBePurchased === false;
  const options = product ? selectableOptions(product) : [];
  const selected = options.every((option) => option.optionValues?.some((value) => value.id === selection[option.id]));
  const description = product?.description?.description?.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ");
  async function add() {
    if (!product || !selected) return;
    try { await addItem(product.sku, quantity, options.map((option) => selection[option.id])); setAdded(true); }
    catch { /* provider displays the failure */ }
  }
  return <div className="store"><StoreHeader /><main className="product-detail-main">
    <Link className="order-back" href="/#collection"><ArrowLeft size={16} /> 모든 상품</Link>
    {loading ? <div className="detail-loading" role="status">상품을 불러오고 있어요.</div> : error || !product ?
      <section className="collection-empty" role="alert"><Package size={35} /><h1>상품을 불러오지 못했어요.</h1><p>{error}</p><button className="order-outline" onClick={() => setReload((n) => n + 1)}>다시 시도</button></section> :
      <div className="product-detail-grid"><div>
        <div className="detail-image"><ProductImage image={images[imageIndex]} alt={productName(product)} loading="eager" /></div>
        {images.length > 1 && <div className="product-thumbnails">{images.map((img, i) => <button key={img.path} className={i === imageIndex ? "active" : ""} onClick={() => setImageIndex(i)} aria-label={`상품 이미지 ${i + 1}`} aria-pressed={i === imageIndex}><ProductImage image={img} alt="" /></button>)}</div>}
      </div><section className="detail-copy">
        <span className="eyebrow">{product.categories?.[0]?.description?.name || "THE EVERYDAY COLLECTION"}</span>
        <h1>{productName(product)}</h1><p className="product-color">{product.sku}</p>
        <p className="detail-price">{productPrice(product, currency)}{product.discounted && product.originalPrice && <del>{product.originalPrice}</del>}</p>
        <p className="detail-description">{description || "매일의 일상에 더하는 좋은 물건. 상품 정보와 선택한 수량을 확인해 주세요."}</p>
        {options.map((option) => <label className="detail-option" key={option.id}>
          {option.name}
          <select value={selection[option.id] || ""} required disabled={busy || unavailable} onChange={(e) => { setSelection((old) => ({ ...old, [option.id]: Number(e.target.value) })); setAdded(false); }}>
            <option value="" disabled>옵션을 선택해 주세요</option>
            {option.optionValues?.slice().sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).map((value) =>
              <option key={value.id} value={value.id}>{optionName(value)}{value.price ? ` (+${value.price})` : ""}</option>
            )}
          </select>
        </label>)}
        <div className="detail-quantity"><span>수량</span><Quantity name={productName(product)} quantity={quantity} min={product.quantityOrderMinimum || 1} max={product.quantityOrderMaximum && product.quantityOrderMaximum > 0 ? product.quantityOrderMaximum : 99} disabled={busy || unavailable} onChange={setQuantity} /></div>
        <button className="continue-shopping" disabled={!ready || busy || unavailable || !selected} onClick={() => { void add(); }}>{added ? <><Check size={17} /> 장바구니에 담았어요</> : unavailable ? "품절된 상품입니다" : <><ShoppingBag size={17} />{busy ? "담고 있어요…" : selected ? "장바구니 담기" : "옵션을 선택해 주세요"}</>}</button>
        {cartError && <p className="order-error" role="alert">{cartError}</p>}
        <Link href="/order" className="cart-keep-shopping">주문 페이지로 이동 <ArrowRight size={15} /></Link>
        <div className="detail-shipping"><Package size={19} /><p>배송비와 세금은 배송지에 따라 주문 페이지에서 안내해 드립니다.</p></div>
      </section></div>}
    {product && !loading && !error && <ProductReviews productId={product.id} />}
  </main><StoreFooter /><span role="status" className="sr-only">{added ? "장바구니에 상품을 담았습니다." : ""}</span></div>;
}
