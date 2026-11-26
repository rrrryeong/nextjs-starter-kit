"use client";

import { useState } from "react";
import { ArrowRight, Plus, Check } from "lucide-react";

import Link from "next/link";
import Image from "next/image";
import { products, money, photo } from "@/lib/shop";
import { useShop } from "@/components/shop-provider";
import { StoreHeader } from "@/components/shop/store-header";
import { StoreFooter } from "@/components/shop/store-footer";

export default function HomePage() {
  const [category, setCategory] = useState("전체");
  const { cart, setCart, ready } = useShop();
  const [added, setAdded] = useState<number | null>(null);
  function change(id: number, amount: number) {
    setCart((old) => ({ ...old, [id]: Math.min(99, Math.max(0, (old[id] || 0) + amount)) }));
  }
  function add(id: number) {
    if (!ready || (cart[id] || 0) >= 99) return;
    change(id, 1);
    setAdded(id);
    window.setTimeout(() => setAdded(null), 1500);
  }
  return (
    <div className="store">
      <StoreHeader />
      <main>
        <section className="store-hero">
          <div className="hero-copy"><span className="eyebrow">THOUGHTFUL THINGS, EVERYDAY.</span><h1>일상에 더하는<br />기분 좋은 온도.</h1><p>매일 손이 가는 물건, 오래 곁에 두고 싶은 취향.<br />당신의 일상을 위한 작은 것들을 만나보세요.</p><a className="shop-link" href="#collection">컬렉션 둘러보기 <ArrowRight size={17} /></a><span className="hero-edition">2026 AUTUMN COLLECTION — VOL. 01</span></div>
          <div className="hero-photo" style={{ backgroundImage: `url(${photo("photo-1600210492486-724fe5c67fb0", 1500)})` }} role="img" aria-label="자연광이 드는 따뜻한 거실"><span>Less, but better.<br /><small>당신만의 공간, 당신만의 속도.</small></span><span className="photo-index">01 / 03</span></div>
        </section>
        <section className="collection" id="collection">
          <div className="collection-heading"><div><span className="eyebrow">THE EVERYDAY EDIT</span><h2>매일의 좋은 물건</h2></div><span className="collection-note">덜어낼수록, 더 좋아지는 일상.</span></div>
          <div className="collection-toolbar"><div className="category-tabs" aria-label="상품 카테고리">{["전체", "리빙", "키친", "패브릭"].map((item) => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)} aria-pressed={category === item}>{item}</button>)}</div><span>{products.filter((p) => category === "전체" || p.category === category).length}개의 상품</span></div>
          <div className="product-grid">{products.filter((p) => category === "전체" || p.category === category).map((product) => <article className="product" key={product.id}><div className="product-image"><Link className="product-image-link" href={`/products/${product.id}`} aria-label={`${product.name} 상세 보기`}><Image src={photo(product.image)} alt={product.name} width={700} height={700} sizes="(max-width: 540px) 50vw, 33vw" />{product.label && <span className="product-label">{product.label}</span>}</Link><button disabled={!ready || (cart[product.id] || 0) >= 99} onClick={() => add(product.id)} aria-label={`${product.name} 장바구니 담기`} className={added === product.id ? "added" : ""}>{added === product.id ? <Check size={19} /> : <Plus size={20} />}</button></div><Link className="product-detail-link" href={`/products/${product.id}`}><div className="product-meta"><h3>{product.name}</h3><span>{product.category}</span></div><p className="product-color">{product.color}</p><p className="product-price">{money(product.price)}</p></Link></article>)}</div>
        </section>
        <section className="store-story" id="story"><span className="eyebrow">OUR POINT OF VIEW</span><h2>좋은 물건은, 일상에 조용히 스며듭니다.</h2><p>유행보다 오래가는 디자인, 꾸밈보다 편안한 쓰임.<br />온도는 매일의 순간을 조금 더 다정하게 만드는 물건을 고릅니다.</p><span className="story-sign">ondo.</span></section>
      </main>
      <StoreFooter />
      <span className="sr-only" role="status">{added ? "장바구니에 상품을 담았습니다." : ""}</span>
    </div>
  );
}
