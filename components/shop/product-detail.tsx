"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "radix-ui";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, Minus, Plus, ShoppingBag, Truck, X, ZoomIn } from "lucide-react";
import { useShop } from "@/components/shop-provider";
import { StoreHeader } from "@/components/shop/store-header";
import { StoreFooter } from "@/components/shop/store-footer";
import { money, photo, products, type Product } from "@/lib/shop";

export function ProductDetail({ product }: { product: Product }) {
  const router = useRouter();
  const { cart, setCart, ready } = useShop();
  const [requestedQuantity, setRequestedQuantity] = useState(1);
  const [notice, setNotice] = useState("");
  const remaining = 99 - (cart[product.id] || 0);
  const quantity = Math.min(requestedQuantity, Math.max(1, remaining));
  const canAdd = ready && remaining > 0;
  const related = [
    ...products.filter((item) => item.id !== product.id && item.category === product.category),
    ...products.filter((item) => item.id !== product.id && item.category !== product.category),
  ].slice(0, 3);

  function addToCart(buy = false) {
    if (!canAdd) return;
    setCart((previous) => ({ ...previous, [product.id]: Math.min(99, (previous[product.id] || 0) + quantity) }));
    setNotice(`${product.name} ${quantity}개를 장바구니에 담았어요.`);
    if (buy) router.push("/order");
  }

  return (
    <div className="store detail-store">
      <StoreHeader />
      <main className="detail-main">
        <nav className="detail-breadcrumb" aria-label="현재 위치">
          <Link href="/">홈</Link><ChevronRight size={12} aria-hidden="true" />
          <Link href="/#collection">{product.category}</Link><ChevronRight size={12} aria-hidden="true" />
          <span aria-current="page">{product.name}</span>
        </nav>

        <section className="detail-overview" aria-labelledby="product-title">
          <div className="detail-gallery">
            <Dialog.Root>
              <Dialog.Trigger asChild>
                <button className="detail-photo" aria-label={`${product.name} 이미지 크게 보기`}>
                  <Image src={photo(product.image, 1400)} alt={product.name} width={1000} height={1100} sizes="(max-width: 800px) 100vw, 50vw" fetchPriority="high" />
                  {product.label && <span className="product-label">{product.label}</span>}
                  <span className="detail-zoom"><ZoomIn size={18} /><span>크게 보기</span></span>
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="detail-image-overlay" />
                <Dialog.Content className="store detail-image-dialog" aria-describedby={undefined}>
                  <Dialog.Title className="sr-only">{product.name} 상품 이미지</Dialog.Title>
                  <Dialog.Close asChild><button className="detail-image-close" aria-label="상품 이미지 닫기"><X size={22} /></button></Dialog.Close>
                  <Image src={photo(product.image, 1800)} alt={product.name} width={1200} height={1320} sizes="(max-width: 850px) 100vw, 850px" />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <div className="detail-photo-caption"><span>THE EVERYDAY EDIT</span><span>ONDO / {String(product.id).padStart(2, "0")}</span></div>
          </div>

          <div className="detail-purchase">
            <span className="eyebrow">{product.englishName.toUpperCase()}</span>
            <h1 id="product-title">{product.name}</h1>
            <p className="detail-price">{money(product.price)}</p>
            <p className="detail-description">{product.description}</p>

            <dl className="detail-delivery">
              <div><dt>배송비</dt><dd>3,000원 <span>· 50,000원 이상 무료</span></dd></div>
              <div><dt>배송 방법</dt><dd>택배 배송</dd></div>
            </dl>

            <fieldset className="detail-option">
              <legend>상품 옵션</legend>
              <label><input type="radio" name="product-option" value={product.color} defaultChecked /><span>{product.color}</span><Check size={16} aria-hidden="true" /></label>
            </fieldset>

            <div className="detail-selection">
              <div><h2>{product.name}</h2><p>{product.color}</p></div>
              <div className="detail-selection-bottom">
                <div className="quantity detail-quantity" aria-label="상품 수량">
                  <button disabled={quantity <= 1 || !canAdd} onClick={() => { setRequestedQuantity(quantity - 1); setNotice(""); }} aria-label="상품 수량 줄이기"><Minus size={15} /></button>
                  <output aria-label="선택한 수량">{quantity}</output>
                  <button disabled={quantity >= remaining || !canAdd} onClick={() => { setRequestedQuantity(quantity + 1); setNotice(""); }} aria-label="상품 수량 늘리기"><Plus size={15} /></button>
                </div>
                <span>{money(product.price * quantity)}</span>
              </div>
            </div>

            <div className="detail-total"><span>총 상품 금액 <small>({quantity}개)</small></span><strong>{money(product.price * quantity)}</strong></div>
            <div className="detail-actions">
              <button className="detail-add" disabled={!canAdd} onClick={() => addToCart()}><ShoppingBag size={17} /> 장바구니 담기</button>
              <button className="detail-buy" disabled={!canAdd} onClick={() => addToCart(true)}>구매하기 <ArrowRight size={17} /></button>
            </div>
            <p className="detail-status" role="status" aria-live="polite">
              {!ready ? "장바구니 정보를 불러오고 있어요." : notice || (remaining === 0 ? "장바구니에 담을 수 있는 최대 수량은 상품당 99개예요." : "")}
            </p>
            <p className="detail-shipping-note"><Truck size={16} />작은 물건도 정성스럽게 준비합니다.</p>
          </div>
        </section>

        <nav className="detail-section-nav" aria-label="상품 상세 정보">
          <a href="#product-story">상품 소개</a><a href="#product-information">상품 정보</a><a href="#product-delivery">배송 · 교환 안내</a>
        </nav>

        <section className="detail-story" id="product-story" aria-labelledby="story-title">
          <span className="eyebrow">A LITTLE THING, A BETTER DAY.</span>
          <h2 id="story-title">매일의 순간에,<br />자연스럽게 스며드는 물건.</h2>
          <p>{product.story}</p>
          <span className="story-sign">ondo.</span>
        </section>

        <div className="detail-information-grid">
          <section className="detail-information" id="product-information" aria-labelledby="information-title">
            <span className="eyebrow">PRODUCT DETAILS</span>
            <h2 id="information-title">조금 더 자세히 살펴보세요.</h2>
            <dl>
              <div><dt>상품명</dt><dd>{product.name}</dd></div>
              <div><dt>소재</dt><dd>{product.material}</dd></div>
              <div><dt>크기 · 구성</dt><dd>{product.size}</dd></div>
              <div><dt>옵션</dt><dd>{product.color}</dd></div>
              <div><dt>관리 방법</dt><dd>{product.care}</dd></div>
            </dl>
            <p className="detail-information-note">화면 환경에 따라 실제 색상과 차이가 있을 수 있습니다. 소재 특성에 따른 결이나 질감의 차이는 자연스러운 현상입니다.</p>
          </section>

          <section className="detail-information" id="product-delivery" aria-labelledby="delivery-title">
            <span className="eyebrow">GOOD TO KNOW</span>
            <h2 id="delivery-title">구매 전 확인해 주세요.</h2>
            <details className="detail-accordion" open>
              <summary>배송 안내 <ChevronDown size={16} aria-hidden="true" /></summary>
              <div><p>배송비는 3,000원이며, 상품 합계 50,000원 이상 주문 시 무료배송입니다. 무료배송 조건은 쿠폰 할인 전 상품 금액을 기준으로 합니다.</p><p>이 쇼핑몰은 샘플 스토어입니다. 주문 화면에서 구매 과정을 체험할 수 있으며 실제 결제와 배송은 진행되지 않습니다.</p></div>
            </details>
            <details className="detail-accordion">
              <summary>교환 · 반품 안내 <ChevronDown size={16} aria-hidden="true" /></summary>
              <div><p>샘플 스토어에서는 실제 교환·반품을 접수하지 않습니다. 상품 수량 변경과 삭제는 장바구니에서 할 수 있습니다.</p></div>
            </details>
          </section>
        </div>

        <section className="detail-related" aria-labelledby="related-title">
          <div className="collection-heading"><div><span className="eyebrow">BETTER TOGETHER</span><h2 id="related-title">함께 두면 더 좋은 물건</h2></div><Link className="detail-all-products" href="/#collection">모든 상품 <ArrowRight size={15} /></Link></div>
          <div className="product-grid">{related.map((item) => (
            <article className="product" key={item.id}>
              <Link className="product-detail-link" href={`/products/${item.id}`}>
                <div className="product-image"><Image src={photo(item.image)} alt={item.name} width={700} height={700} sizes="(max-width: 540px) 50vw, 33vw" />{item.label && <span className="product-label">{item.label}</span>}</div>
                <div className="product-meta"><h3>{item.name}</h3><span>{item.category}</span></div>
                <p className="product-color">{item.color}</p><p className="product-price">{money(item.price)}</p>
              </Link>
            </article>
          ))}</div>
        </section>
        <Link className="detail-back" href="/#collection"><ArrowLeft size={16} /> 컬렉션으로 돌아가기</Link>
      </main>
      <StoreFooter />
    </div>
  );
}
