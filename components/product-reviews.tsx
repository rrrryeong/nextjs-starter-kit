"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, MessageSquareText, Star } from "lucide-react";
import { useShop } from "@/components/shop-provider";
import { ApiError, REVIEW_MAX_LENGTH, REVIEW_MIN_LENGTH, shopApi, type ProductReviews as ReviewData } from "@/lib/shopizer";

const ratingLabels = ["", "별로예요", "그저 그래요", "괜찮아요", "좋아요", "최고예요"];

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const filled = Math.round(value);
  return <span className="review-stars" aria-hidden="true">
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} className={n <= filled ? "filled" : ""} />)}
  </span>;
}

export function ProductReviews({ productId }: { productId: number }) {
  const { customer } = useShop();
  const [data, setData] = useState<ReviewData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const customerId = customer?.id;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try { const next = await shopApi<ReviewData>(`reviews/${productId}`, { signal: controller.signal }); setData(next); setLoadError(""); }
      catch (e) { if (!controller.signal.aborted) setLoadError(e instanceof Error ? e.message : "리뷰를 불러오지 못했어요."); }
    }
    void load();
    return () => controller.abort();
  }, [productId, customerId, reload]);

  const length = Array.from(content.trim()).length;
  const valid = rating >= 1 && length >= REVIEW_MIN_LENGTH && length <= REVIEW_MAX_LENGTH;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!rating) { setError("별점을 선택해 주세요."); return; }
    if (length < REVIEW_MIN_LENGTH) { setError(`리뷰 내용을 ${REVIEW_MIN_LENGTH}자 이상 입력해 주세요.`); return; }
    setSaving(true); setError(""); setSaved(false);
    try {
      const next = await shopApi<ReviewData>(`reviews/${productId}`, { method: "POST", body: JSON.stringify({ rating, content: content.trim() }) });
      setData(next); setRating(0); setContent(""); setSaved(true);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { setError("로그인이 만료됐어요. 다시 로그인해 주세요."); setReload((n) => n + 1); }
      else if (e instanceof ApiError && e.status === 409) { setError(e.message); setReload((n) => n + 1); }
      else setError(e instanceof Error ? e.message : "리뷰를 저장하지 못했어요.");
    } finally { setSaving(false); }
  }

  let composer;
  if (!data) composer = null;
  else if (!data.signedIn) {
    composer = <p className="order-note">리뷰는 로그인한 회원만 작성할 수 있어요. <Link href="/account">로그인하기 <ArrowRight size={12} /></Link></p>;
  } else if (data.reviewed) {
    composer = <p className="order-note">{saved ? "리뷰를 등록했어요. 소중한 후기 감사합니다." : "이 상품에 작성한 리뷰가 있어요. 리뷰는 상품당 한 번 작성할 수 있어요."}</p>;
  } else {
    composer = <form className="review-form" onSubmit={(e) => void submit(e)} noValidate>
      <fieldset className="review-rating" disabled={saving}>
        <legend>별점</legend>
        <div>
          {[1, 2, 3, 4, 5].map((n) => <label key={n} className={n <= rating ? "filled" : ""}>
            <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => { setRating(n); setError(""); }} />
            <Star size={24} aria-hidden="true" /><span className="sr-only">{n}점 {ratingLabels[n]}</span>
          </label>)}
          <span className="review-rating-label" aria-hidden="true">{rating ? `${rating}점 · ${ratingLabels[rating]}` : "별점을 선택해 주세요"}</span>
        </div>
      </fieldset>
      <label className="review-content">리뷰 내용
        <textarea name="content" rows={5} value={content} maxLength={REVIEW_MAX_LENGTH} disabled={saving} placeholder="상품을 사용해 본 경험을 들려주세요." onChange={(e) => { setContent(e.target.value); setError(""); }} aria-describedby="review-count" />
      </label>
      <p id="review-count" className="review-count">{length} / {REVIEW_MAX_LENGTH}자 · 최소 {REVIEW_MIN_LENGTH}자</p>
      {error && <p className="order-error" role="alert">{error}</p>}
      <button type="submit" className="continue-shopping" disabled={saving || !valid}>{saving ? "등록하고 있어요…" : "리뷰 등록"}</button>
      <p className="order-note">등록한 리뷰는 수정하거나 삭제할 수 없어요. 작성자 이름은 일부만 표시돼요.</p>
    </form>;
  }

  return <section className="product-reviews" aria-labelledby="product-reviews-heading">
    <div className="reviews-heading">
      <div><span className="eyebrow">REVIEWS</span><h2 id="product-reviews-heading">상품 리뷰 <small>{data?.count ?? ""}</small></h2></div>
      {!!data?.count && <p className="reviews-average"><Stars value={data.average} size={16} /><strong>{data.average.toFixed(1)}</strong><span>/ 5</span><span className="sr-only">평균 별점 {data.average.toFixed(1)}점, 리뷰 {data.count}개</span></p>}
    </div>
    {loadError ? <div className="store-inline-alert" role="alert">{loadError}<button type="button" onClick={() => setReload((n) => n + 1)}>다시 시도</button></div> :
      !data ? <p className="order-note" role="status">리뷰를 불러오고 있어요.</p> :
      <div className="reviews-layout">
        <div className="review-composer">{composer}</div>
        {data.reviews.length ? <ul className="review-list">
          {data.reviews.map((review) => <li key={review.id}>
            <div className="review-meta"><Stars value={review.rating} /><span className="sr-only">별점 {review.rating}점</span><strong>{review.author}</strong>{review.mine && <span className="review-mine">내 리뷰</span>}<time dateTime={review.date}>{review.date}</time></div>
            <p>{review.content}</p>
          </li>)}
        </ul> : <div className="review-empty"><MessageSquareText size={28} strokeWidth={1.2} /><p>아직 작성된 리뷰가 없어요.<br />첫 리뷰를 남겨 주세요.</p></div>}
      </div>}
    <span role="status" className="sr-only">{saved ? "리뷰를 등록했습니다." : ""}</span>
  </section>;
}
