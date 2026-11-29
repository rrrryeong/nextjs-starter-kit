"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Minus, Plus, ShoppingBag, UserRound, X } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useShop } from "@/components/shop-provider";
import { imageUrl, money, productName, productPrice, type Image, type CartItem } from "@/lib/shopizer";

export function ProductImage({ image, alt, className, loading = "lazy" }: { image?: Image; alt: string; className?: string; loading?: "lazy" | "eager" }) {
  const src = imageUrl(image);
  // Product images use our same-origin streaming proxy with an immediate fallback.
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={src} className={className} src={src} alt={alt} loading={loading} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/product-placeholder.svg"; }} />;
}
export function Quantity({ quantity, min = 0, max = 99, disabled, onChange, name }: { quantity: number; min?: number; max?: number; disabled?: boolean; onChange: (quantity: number) => void; name: string }) {
  return <div className="quantity"><button type="button" disabled={disabled || quantity <= min} onClick={() => onChange(quantity - 1)} aria-label={`${name} 수량 줄이기`}><Minus size={14} /></button><span aria-live="polite">{quantity}</span><button type="button" disabled={disabled || quantity >= max} onClick={() => onChange(quantity + 1)} aria-label={`${name} 수량 늘리기`}><Plus size={14} /></button></div>;
}
export function CartRow({ item, order = false, disabled = false }: { item: CartItem; order?: boolean; disabled?: boolean }) {
  const { busy, changeItem, store, cart } = useShop();
  const name = productName(item);
  const duplicates = (cart?.products.filter((p) => p.sku === item.sku).length || 0) > 1;
  return <div className={order ? "order-product" : "cart-item"}><ProductImage image={item.image} alt={name} /><div><h3>{name}</h3><p>{productPrice(item, store?.currency || "CAD")}</p>{item.cartItemattributes?.map((a) => <p key={a.id} className="cart-option">{a.option?.name} · {a.optionValue?.name}</p>)}<Quantity quantity={item.quantity} disabled={disabled || busy || duplicates} max={item.quantityOrderMaximum || 99} name={name} onChange={(q) => { void changeItem(item.sku, q).catch(() => {}); }} />{duplicates && <p className="order-note">동일 상품의 여러 옵션은 상점에 변경을 문의해 주세요.</p>}</div><strong className="line-total">{item.displaySubTotal || money(item.subTotal, store?.currency)}</strong>{!duplicates && <button type="button" className="remove-item" disabled={disabled || busy} onClick={() => { void changeItem(item.sku, 0).catch(() => {}); }} aria-label={`${name} 삭제`}><X size={16} /></button>}</div>;
}
export function StoreHeader() {
  const { cart, customer, ready, busy, error, refreshCart, store } = useShop();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  useEffect(() => {
    if (!open) return;
    let active = true;
    refreshCart().catch((e) => { if (active) setRefreshError(e.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open, refreshCart]);
  const count = cart?.quantity || 0;
  function changeOpen(next: boolean) { setOpen(next); if (next) { setLoading(true); setRefreshError(""); } }
  return <>
    <div className="store-announcement">매일 곁에 두고 싶은 물건, 온도에서 만나보세요. <ArrowUpRight size={12} /></div>
    <header className="store-header"><Link className="store-logo" href="/">ondo<span>온도</span></Link><nav aria-label="메인 메뉴"><Link href="/#collection">모든 상품</Link><Link href="/#story">우리의 이야기 <ArrowUpRight size={13} /></Link></nav><div className="store-actions"><Link href="/account" className="account-trigger" aria-label={customer ? "내 계정" : "로그인"}><UserRound size={19} /><span>{customer ? "내 계정" : "로그인"}</span></Link><Sheet open={open} onOpenChange={changeOpen}><SheetTrigger asChild><button className="cart-trigger" disabled={!ready} aria-label={`장바구니 ${count}개`}><ShoppingBag size={19} /><span>장바구니</span><b>{count}</b></button></SheetTrigger><SheetContent className="store cart-panel store-cart-sheet" showCloseButton={false}><div className="cart-title"><SheetTitle>장바구니 <small>{count}</small></SheetTitle><SheetClose asChild><button aria-label="장바구니 닫기"><X /></button></SheetClose></div><SheetDescription className="sr-only">선택한 상품과 수량을 확인하고 주문할 수 있습니다.</SheetDescription><div className="cart-items">{loading && <p className="order-note" role="status">장바구니를 확인하고 있어요.</p>}{refreshError && <p role="alert" className="order-error">{refreshError}</p>}{error && <p role="alert" className="order-error">{error}</p>}{!count ? <div className="cart-empty"><ShoppingBag size={36} strokeWidth={1} /><p>장바구니가 비어 있어요.</p><SheetClose asChild><Link href="/#collection">좋은 물건 만나러 가기 <ArrowRight size={15} /></Link></SheetClose></div> : cart?.products.map((p) => <CartRow item={p} key={`${p.id}-${p.sku}`} />)}</div>{cart && count > 0 && <div className="cart-total"><div><span>상품 합계</span><strong>{cart.displaySubTotal || money(cart.subtotal, store?.currency)}</strong></div><p>배송비와 세금은 주문 페이지에서 확인할 수 있어요.</p>{!busy && !loading && !refreshError && <SheetClose asChild><Link className="continue-shopping" href="/order">주문하기 <ArrowRight size={16} /></Link></SheetClose>}<SheetClose asChild><button className="cart-keep-shopping">계속 쇼핑하기</button></SheetClose></div>}</SheetContent></Sheet></div></header>
  </>;
}
export function StoreFooter() {
  const { store } = useShop();
  return <footer className="store-footer"><div><Link className="store-logo" href="/">ondo<span>온도</span></Link><p>일상을 위한, 적당한 온도.</p></div><div className="footer-right">{store?.email && <a href={`mailto:${store.email}`}>{store.email}</a>}{store?.phone && <span>{store.phone}</span>}<span>© 2026 ONDO. ALL RIGHTS RESERVED.</span></div></footer>;
}
