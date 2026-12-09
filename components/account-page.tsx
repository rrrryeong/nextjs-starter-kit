"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Gift, LogOut, Package, UserRound } from "lucide-react";
import { StoreHeader, StoreFooter } from "@/components/storefront";
import { AccountDetails } from "@/components/account-details";
import { useShop } from "@/components/shop-provider";
import { shopApi, money, couponLastValidDate, type CustomerCoupon, type Order } from "@/lib/shopizer";

const statusLabels: Record<string, string> = { ORDERED: "주문 접수", PROCESSED: "처리 중", DELIVERED: "배송 완료", REFUNDED: "환불 완료", CANCELED: "취소됨" };
export default function AccountPage({ initialMode = "login" }: { initialMode?: "login" | "register" }) {
  const { customer, ready, currency, settings, refreshCustomer, logout } = useShop();
  const [mode, setMode] = useState(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [coupons, setCoupons] = useState<CustomerCoupon[]>([]);
  const [couponError, setCouponError] = useState("");
  const [couponReload, setCouponReload] = useState(0);
  const [welcomeCoupons, setWelcomeCoupons] = useState<CustomerCoupon[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [reload, setReload] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  useEffect(() => {
    if (!customer) return;
    const controller = new AbortController();
    shopApi<CustomerCoupon[]>("auth/customer/coupons", { signal: controller.signal })
      .then((items) => { setCoupons(items); setCouponError(""); })
      .catch((e) => { if (!controller.signal.aborted) setCouponError(e instanceof Error ? e.message : "쿠폰을 불러오지 못했어요."); });
    return () => controller.abort();
  }, [customer, couponReload]);
  useEffect(() => {
    if (!customer) return;
    const controller = new AbortController();
    async function load() {
      setLoading(true); setOrderError("");
      await shopApi<{ orders: Order[]; totalPages: number }>(`auth/orders?page=${page}&count=10`, { signal: controller.signal }).then((data) => { setOrders(data.orders || []); setPages(data.totalPages || 0); }).catch((e) => { if (!controller.signal.aborted) setOrderError(e.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }
    void load();
    return () => controller.abort();
  }, [customer, page, reload]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const data = new FormData(event.currentTarget);
    if (mode === "register" && data.get("password") !== data.get("repeatPassword")) { setError("비밀번호가 일치하지 않아요."); return; }
    setBusy(true); setError("");
    try {
      const session = await shopApi<{ welcomeCoupons: CustomerCoupon[] }>("session", { method: "POST", body: JSON.stringify({ action: mode, email: data.get("email"), password: data.get("password"), repeatPassword: data.get("repeatPassword"), firstName: data.get("firstName"), lastName: data.get("lastName") }) });
      setWelcomeCoupons(mode === "register" ? session.welcomeCoupons : []);
      await refreshCustomer(); setPage(0); setCouponReload((n) => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "로그인하지 못했어요."); }
    finally { setBusy(false); }
  }
  return <div className="store"><StoreHeader /><main className="account-main"><Link className="order-back" href="/"><ArrowLeft size={16} /> 쇼핑몰로 돌아가기</Link>{!ready ? <p className="detail-loading" role="status">회원 정보를 확인하고 있어요.</p> : customer ? <>
    <div className="account-heading"><div><span className="eyebrow">YOUR EVERYDAY, ONDO</span><h1>{customer.firstName || customer.lastName || "회원"}님, 안녕하세요.</h1><p>{customer.emailAddress}</p></div><button className="order-outline" disabled={busy} onClick={async () => { setBusy(true); setError(""); try { await logout(); setSelectedOrder(null); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }}><LogOut size={15} /> 로그아웃</button></div>
    {welcomeCoupons.length > 0 && <div className="account-coupon-notice" role="status"><Gift size={24} /><div><strong>가입 쿠폰 {welcomeCoupons.length}장이 발급됐어요.</strong>{welcomeCoupons.map((coupon) => <p key={coupon.id}>{coupon.name} · {money(coupon.discountAmount, coupon.currency)} 할인 · {coupon.minimumOrderAmount > 0 ? `${money(coupon.minimumOrderAmount, coupon.currency)} 이상 구매 시` : "최소 주문 금액 없음"}</p>)}</div></div>}
    <AccountDetails key={customer.id} customer={customer} />
    <section className="order-section"><h2><Gift size={20} /> 내 쿠폰</h2>{couponError ? <div className="store-inline-alert" role="alert">{couponError}<button onClick={() => setCouponReload((n) => n + 1)}>다시 시도</button></div> : coupons.length ? <div className="account-coupons">{coupons.map((coupon) => <article key={coupon.id}><div><strong>{coupon.name}</strong><p>{money(coupon.discountAmount, coupon.currency)} 할인 · {money(coupon.minimumOrderAmount, coupon.currency)} 이상 주문 시</p><small>{coupon.expiresAt ? `${couponLastValidDate(coupon.expiresAt)}까지` : "만료일 없음"}</small></div><span>{({ AVAILABLE: "사용 가능", RESERVED: "사용 중", USED: "사용 완료", EXPIRED: "기간 만료" })[coupon.status]}</span></article>)}</div> : <p className="order-note">보유한 쿠폰이 없어요.</p>}</section>
    {error && <p className="order-error" role="alert">{error}</p>}<section className="order-section"><h2><Package size={20} /> 주문 내역</h2>{loading ? <p className="order-note" role="status">주문 내역을 불러오고 있어요.</p> : orderError ? <div className="store-inline-alert" role="alert">{orderError}<button onClick={() => setReload((n) => n + 1)}>다시 시도</button></div> : !orders.length ? <div className="collection-empty"><Package size={34} strokeWidth={1} /><h3>아직 주문한 물건이 없어요.</h3><p>일상에 더할 물건들을 만나보세요.</p><Link className="shop-link" href="/#collection">상품 둘러보기 <ArrowRight size={16} /></Link></div> : <div className="account-orders">{orders.map((order) => <article key={order.id}><div><span className="eyebrow">ORDER #{order.id}</span><h3>{statusLabels[order.orderStatus] || order.orderStatus}</h3><p>{new Date(order.datePurchased).toLocaleDateString("ko-KR")}</p></div><div><strong>{order.total?.text || money(order.total?.value || 0, order.currency || currency)}</strong><button className="order-outline" onClick={async () => { setBusy(true); setOrderError(""); try { setSelectedOrder(await shopApi<Order>(`auth/orders/${order.id}`)); } catch (e) { setOrderError((e as Error).message); } finally { setBusy(false); } }} disabled={busy}>주문 상세 <ArrowRight size={13} /></button></div></article>)}</div>}{pages > 1 && <nav className="store-pagination" aria-label="주문 내역 페이지"><button disabled={loading || page === 0} onClick={() => setPage((n) => n - 1)} aria-label="이전 페이지"><ChevronLeft size={17} /></button><span>{page + 1} / {pages}</span><button disabled={loading || page + 1 >= pages} onClick={() => setPage((n) => n + 1)} aria-label="다음 페이지"><ChevronRight size={17} /></button></nav>}</section>
    {selectedOrder && <section className="order-section" aria-label="선택한 주문 상세"><h2>주문 #{selectedOrder.id}</h2><p className="order-note">{statusLabels[selectedOrder.orderStatus] || selectedOrder.orderStatus}</p>{selectedOrder.products?.map((product) => <div className="order-detail-line" key={product.id}>
      <div>
        <span>{product.productName || product.sku}</span>
        {product.attributes?.map((attribute, index) => <p key={index} className="cart-option">{attribute.attributeName} · {attribute.attributeValue}</p>)}
      </div>
      <span>{product.orderedQuantity}개</span>
    </div>)}<button className="order-outline" onClick={() => setSelectedOrder(null)}>상세 닫기</button></section>}
  </> : <div className="account-auth-grid"><section className="account-welcome"><span className="eyebrow">MAKE YOURSELF AT HOME.</span><h1>당신의 취향이<br />머무는 곳.</h1><p>온도와 함께하는 일상.<br />계정을 만들고 주문 내역을 편하게 확인하세요.</p><UserRound size={60} strokeWidth={.7} /></section><section className="account-form"><div className="account-tabs"><button className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); }}>로그인</button><button className={mode === "register" ? "active" : ""} onClick={() => { setMode("register"); setError(""); }}>회원가입</button></div><h2>{mode === "login" ? "다시 만나서 반가워요." : "온도에 오신 걸 환영해요."}</h2><form onSubmit={submit} className="account-fields">{mode === "register" && <><div className="name-fields"><label>성<input name="lastName" autoComplete="family-name" required maxLength={50} /></label><label>이름<input name="firstName" autoComplete="given-name" required maxLength={50} /></label></div></>}<label>이메일<input name="email" type="email" autoComplete="username" placeholder="you@example.com" required maxLength={150} /></label><label>비밀번호<input name="password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} required minLength={mode === "register" ? 8 : undefined} maxLength={100} /></label>{mode === "register" && <label>비밀번호 확인<input name="repeatPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={100} /></label>}{error && <p className="order-error" role="alert">{error}</p>}<button type="submit" className="continue-shopping" disabled={busy || !settings}>{busy ? "확인하고 있어요…" : mode === "login" ? "로그인" : "계정 만들기"}<ArrowRight size={16} /></button></form></section></div>}</main><StoreFooter /></div>;
}
