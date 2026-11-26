"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Dialog } from "radix-ui";
import { ArrowRight, ArrowUpRight, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useShop } from "@/components/shop-provider";
import { money, orderSummary, photo, products } from "@/lib/shop";

export function StoreHeader() {
  const [open, setOpen] = useState(false);
  const { cart, setCart, ready } = useShop();
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const summary = orderSummary(cart);

  function change(id: number, amount: number) {
    setCart((previous) => ({ ...previous, [id]: Math.min(99, Math.max(0, (previous[id] || 0) + amount)) }));
  }

  return (
    <>
      <div className="store-announcement">작은 변화로 채우는 일상. 5만원 이상 무료배송 <ArrowUpRight size={12} /></div>
      <header className="store-header">
        <Link className="store-logo" href="/">ondo<span>온도</span></Link>
        <nav aria-label="메인 메뉴">
          <Link href="/#collection">모든 상품</Link>
          <Link href="/#story">우리의 이야기 <ArrowUpRight size={13} /></Link>
        </nav>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild>
            <button className="cart-trigger" aria-label={`장바구니 ${count}개`}><ShoppingBag size={19} /><span>장바구니</span><b>{count}</b></button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="cart-overlay" />
            <Dialog.Content className="store cart-panel store-cart-dialog" aria-describedby={undefined}>
              <div className="cart-title">
                <Dialog.Title>장바구니 <small>{count}</small></Dialog.Title>
                <Dialog.Close asChild><button aria-label="장바구니 닫기"><X /></button></Dialog.Close>
              </div>
              <div className="cart-items">
                {count === 0 ? (
                  <div className="cart-empty"><ShoppingBag size={36} strokeWidth={1} /><p>장바구니가 비어 있어요.</p><Dialog.Close asChild><button>좋은 물건 만나러 가기 <ArrowRight size={15} /></button></Dialog.Close></div>
                ) : products.filter((product) => cart[product.id] > 0).map((product) => (
                  <div className="cart-item" key={product.id}>
                    <Link href={`/products/${product.id}`} onClick={() => setOpen(false)} aria-label={`${product.name} 상세 보기`}><Image src={photo(product.image, 200)} alt={product.name} width={85} height={100} /></Link>
                    <div>
                      <h3><Link href={`/products/${product.id}`} onClick={() => setOpen(false)}>{product.name}</Link></h3>
                      <p>{money(product.price)}</p>
                      <div className="quantity">
                        <button onClick={() => change(product.id, -1)} aria-label={`${product.name} 수량 줄이기`}><Minus size={14} /></button>
                        <span>{cart[product.id]}</span>
                        <button disabled={cart[product.id] >= 99} onClick={() => change(product.id, 1)} aria-label={`${product.name} 수량 늘리기`}><Plus size={14} /></button>
                      </div>
                    </div>
                    <button className="remove-item" onClick={() => setCart((previous) => ({ ...previous, [product.id]: 0 }))} aria-label={`${product.name} 삭제`}><X size={16} /></button>
                  </div>
                ))}
              </div>
              {count > 0 && (
                <div className="cart-total">
                  <div><span>상품 합계</span><strong>{money(summary.subtotal)}</strong></div>
                  <div><span>배송비</span><span>{summary.shipping === 0 ? "무료" : money(summary.shipping)}</span></div>
                  <div className="final-total"><span>총 결제 예상 금액</span><strong>{money(summary.total)}</strong></div>
                  <p>주문 페이지에서 테스트 쿠폰을 사용할 수 있습니다.</p>
                  {ready && <Link className="continue-shopping" href="/order" onClick={() => setOpen(false)}>구매하기 <ArrowRight size={16} /></Link>}
                  <Dialog.Close asChild><button className="cart-keep-shopping">계속 쇼핑하기 <ArrowRight size={16} /></button></Dialog.Close>
                </div>
              )}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </header>
    </>
  );
}
