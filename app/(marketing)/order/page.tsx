"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Package, Ticket } from "lucide-react";
import { useShop } from "@/components/shop-provider";
import { CartRow, StoreHeader, StoreFooter } from "@/components/storefront";
import { DEFAULT_COUNTRY, cartPath, shopApi, money, numericTotal, normalizeAddress, orderTotalLabel, couponUnavailableReason, type Address, type CustomerCoupon, type Shipping, type OrderTotals, type Confirmation, type Zone } from "@/lib/shopizer";

export default function OrderPage() {
  const { cart, busy, ready, customer, currency, settings, error: cartError, selectCoupon, completeOrder, refreshCart, lockCart, unlockCart } = useShop();
  const [coupons, setCoupons] = useState<CustomerCoupon[]>([]);
  const [couponError, setCouponError] = useState("");
  const [address, setAddress] = useState<Required<Address>>(() => normalizeAddress({ country: DEFAULT_COUNTRY }));
  const [email, setEmail] = useState("");
  const [zoneResult, setZoneResult] = useState<{ country: string; items: Zone[] } | null>(null);
  const [zoneError, setZoneError] = useState("");
  const [shipping, setShipping] = useState<Shipping | null>(null);
  const [quote, setQuote] = useState<number | null>(null);
  const [totals, setTotals] = useState<OrderTotals | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState<Confirmation | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState("");
  const [agreement, setAgreement] = useState(false);
  const [reload, setReload] = useState(0);
  const initialized = useRef(false);
  const submitLock = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!customer) return;
    const controller = new AbortController();
    shopApi<CustomerCoupon[]>("auth/customer/coupons", { signal: controller.signal })
      .then((items) => { setCoupons(items); setCouponError(""); })
      .catch((e) => { if (!controller.signal.aborted) setCouponError(e instanceof Error ? e.message : "쿠폰을 불러오지 못했어요."); });
    return () => controller.abort();
  }, [customer]);
  const items = cart?.products || [];
  const virtual = items.length > 0 && items.every((p) => p.productVirtual);
  const shippingReady = virtual || (!!shipping && (!!quote || shipping.freeShipping));
  const payment = settings?.paymentMethods[0];
  const amount = totals ? numericTotal(totals) : null;
  const working = busy || quoting || submitting;
  const selectedCoupon = coupons.find((coupon) => coupon.id === cart?.customerCouponId);
  const selectedCouponUnavailable = selectedCoupon ? couponUnavailableReason(selectedCoupon, items, currency) : null;
  const [previousCart, setPreviousCart] = useState(cart);
  if (previousCart !== cart) {
    setPreviousCart(cart); setShipping(null); setQuote(null); setTotals(null); setAgreement(false);
  }
  useEffect(() => {
    if (!ready || initialized.current) return;
    initialized.current = true;
    const saved = normalizeAddress(customer?.delivery || customer?.billing);
    setAddress({ ...saved, firstName: saved.firstName || customer?.firstName || "", lastName: saved.lastName || customer?.lastName || "", country: DEFAULT_COUNTRY, ...(saved.country !== DEFAULT_COUNTRY ? { zone: "", stateProvince: "" } : {}) });
    setEmail(customer?.emailAddress || "");
  }, [ready, customer]);
  useEffect(() => {
    if (!cart || !shippingReady) return;
    const controller = new AbortController();
    const query = quote ? `?quote=${quote}` : "";
    async function calculate() {
      setCalculating(true); setTotals(null);
      await shopApi<OrderTotals>(`${cartPath(cart!.code)}/total${query}`, { signal: controller.signal }).then(setTotals).catch((e) => { if (!controller.signal.aborted) setError(e.message); }).finally(() => { if (!controller.signal.aborted) setCalculating(false); });
    }
    void calculate();
    return () => controller.abort();
  }, [cart, shippingReady, quote, reload]);
  const zonesReady = zoneResult?.country === address.country;
  const zones = zonesReady ? zoneResult.items : [];
  useEffect(() => {
    if (!address.country) return;
    const controller = new AbortController();
    shopApi<Zone[]>(`zones?code=${encodeURIComponent(address.country)}`, { signal: controller.signal }).then((items) => { setZoneResult({ country: address.country, items }); setZoneError(""); }).catch((e) => { if (!controller.signal.aborted) setZoneError(e.message); });
    return () => controller.abort();
  }, [address.country, reload]);
  function changeAddress(key: Exclude<keyof Address, "country">, value: string) {
    setAddress((old) => ({ ...old, [key]: value }));
    setShipping(null); setQuote(null); setTotals(null); setAgreement(false);
  }
  useEffect(() => {
    if (!ready || !cart || virtual || busy || completed || uncertain || !zonesReady || zoneError) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (!form.current?.checkValidity()) return;
      setQuoting(true); setError(""); setShipping(null); setQuote(null); setTotals(null); setAgreement(false);
      try {
        const next = await shopApi<Shipping>(`${cartPath(cart.code)}/shipping`, {
          method: "POST", signal: controller.signal,
          body: JSON.stringify({ countryCode: DEFAULT_COUNTRY, postalCode: address.postalCode }),
        });
        if (controller.signal.aborted) return;
        setShipping(next);
        const selected = next.selectedShippingOption || next.shippingOptions?.[0];
        setQuote(selected?.shippingQuoteOptionId || null);
        if (!next.freeShipping && !selected?.shippingQuoteOptionId) setError("배송 가능한 방법을 찾지 못했어요. 배송지를 확인해 주세요.");
      } catch (e) {
        if (!controller.signal.aborted) setError((e as Error).message);
      } finally {
        if (!controller.signal.aborted) setQuoting(false);
      }
    }, 500);
    return () => { window.clearTimeout(timer); controller.abort(); setQuoting(false); };
  }, [ready, cart, virtual, busy, completed, uncertain, zonesReady, zoneError, address, email, reload]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current || selectedCouponUnavailable || uncertain || !zonesReady || zoneError || working || calculating || !cart || !shippingReady || !totals || amount === null || !payment || !agreement) return;
    if (!lockCart()) return;
    submitLock.current = true; setSubmitting(true); setError("");
    let checkoutSent = false;
    try {
      const shopper = { firstName: address.firstName, lastName: address.lastName, emailAddress: customer?.emailAddress || email, billing: address, delivery: address, language: settings?.language, storeCode: settings?.store };
      if (customer) await shopApi("auth/customer/address", { method: "PATCH", body: JSON.stringify(shopper) });
      const payload = { paymentAttemptId: crypto.randomUUID(), currency, customerAgreement: true, ...(quote ? { shippingQuote: quote } : {}), payment: { paymentModule: payment.module, paymentType: payment.type, transactionType: payment.module === "assumed-paid" ? "AUTHORIZECAPTURE" : "AUTHORIZE", amount: String(amount) }, ...(!customer ? { customer: shopper } : {}) };
      checkoutSent = true;
      const confirmation = await shopApi<Confirmation>(`${customer ? "auth/" : ""}${cartPath(cart.code)}/checkout`, { method: "POST", body: JSON.stringify(payload) });
      if (!confirmation?.id) throw new Error("주문 결과를 확인하지 못했어요.");
      setCompleted(confirmation); completeOrder();
    } catch (e) {
      if (checkoutSent) setUncertain(true);
      setError(checkoutSent ? `${(e as Error).message} 주문이 접수되었을 수 있으니 주문 내역이나 상점에 확인해 주세요.` : (e as Error).message);
      if (checkoutSent) { try { await refreshCart(); } catch { /* keep the original outcome message */ } }
    } finally { setSubmitting(false); submitLock.current = false; unlockCart(); }
  }
  return <div className="store order-store"><StoreHeader /><main className="order-main"><Link className="order-back" href="/#collection"><ArrowLeft size={16} /> 쇼핑 계속하기</Link>{!ready ? <p className="detail-loading" role="status">주문 정보를 불러오고 있어요.</p> : completed ? <section className="order-complete"><CheckCircle2 size={48} strokeWidth={1.3} /><span className="eyebrow">THANK YOU FOR YOUR ORDER</span><h1>주문이 접수되었어요.</h1><p>주문 번호 #{completed.id}</p><p>총 주문 금액 {completed.total?.grandTotal}</p><p className="order-note">{payment?.module === "assumed-paid" ? "결제 완료로 처리되었습니다." : `${payment?.label} 안내는 상점의 주문 확인 메시지를 확인해 주세요.`}</p><Link className="continue-shopping" href={customer ? "/account" : "/"}>{customer ? "주문 내역 확인" : "쇼핑몰로 돌아가기"}<ArrowRight size={16} /></Link></section> : items.length === 0 ? <section className="order-complete"><Package size={45} strokeWidth={1} /><h1>주문할 상품이 없어요.</h1><p>장바구니에 좋아하는 물건을 담아주세요.</p>{error && <p className="order-error" role="alert">{error}</p>}<Link className="continue-shopping" href="/#collection">상품 둘러보기 <ArrowRight size={16} /></Link></section> : <>
    <div className="checkout-heading"><div><span className="eyebrow">YOUR EVERYDAY, ONDO</span><h1 className="order-heading">주문하기</h1><p className="order-intro">선택한 물건과 배송 정보를 확인해 주세요.</p></div><span className="checkout-steps">01 장바구니 <ArrowRight size={12} /> <b>02 주문</b> <ArrowRight size={12} /> 03 완료</span></div>
    <form ref={form} onSubmit={submit} className="order-grid"><div>
      <section className="order-section"><h2>주문 상품 <small>{cart?.quantity}개</small></h2>{items.map((p) => <CartRow key={`${p.id}-${p.sku}`} item={p} order />)}{cartError && <p role="alert" className="order-error">{cartError}</p>}</section>
      <section className="order-section"><h2>주문자</h2>{customer ? <div className="account-info"><div><strong>{customer.firstName} {customer.lastName}</strong><p>{customer.emailAddress}</p></div><Link href="/account">내 계정</Link></div> : <><p className="order-note">비회원으로 주문할 수 있어요. <Link href="/account">로그인하기 <ArrowRight size={12} /></Link></p><label className="checkout-email">이메일<input type="email" name="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={working} placeholder="주문 안내를 받을 이메일" /></label></>}</section>
      <section className="order-section"><h2>배송 정보</h2><div className="delivery-fields"><label>성<input name="lastName" autoComplete="family-name" required maxLength={50} value={address.lastName} onChange={(e) => changeAddress("lastName", e.target.value)} disabled={working} /></label><label>이름<input name="firstName" autoComplete="given-name" required maxLength={50} value={address.firstName} onChange={(e) => changeAddress("firstName", e.target.value)} disabled={working} /></label><label>연락처<input name="phone" type="tel" autoComplete="tel" required maxLength={25} value={address.phone} onChange={(e) => changeAddress("phone", e.target.value)} disabled={working} /></label><label>도시<input name="city" autoComplete="address-level2" required maxLength={100} value={address.city} onChange={(e) => changeAddress("city", e.target.value)} disabled={working} /></label><label>주 / 지역{zones.length ? <select name="zone" autoComplete="address-level1" required value={address.zone || ""} onChange={(e) => changeAddress("zone", e.target.value)} disabled={working}><option value="" disabled>지역 선택</option>{zones.map((z) => <option key={z.code} value={z.code}>{z.name}</option>)}</select> : <input name="state" autoComplete="address-level1" maxLength={100} value={address.stateProvince || ""} onChange={(e) => changeAddress("stateProvince", e.target.value)} disabled={working} />}</label><label className="full-field">주소<input name="address" autoComplete="street-address" required maxLength={200} value={address.address} onChange={(e) => changeAddress("address", e.target.value)} disabled={working} /></label><label>우편번호<input name="postalCode" autoComplete="postal-code" required maxLength={20} value={address.postalCode} onChange={(e) => changeAddress("postalCode", e.target.value)} disabled={working} /></label></div>{zoneError && <p className="order-error" role="alert">{zoneError}<button type="button" onClick={() => setReload((n) => n + 1)}>지역 다시 불러오기</button></p>}</section>
      {customer && <section className="order-section"><h2><Ticket size={19} /> 내 쿠폰</h2>{couponError && <p className="order-error" role="alert">{couponError}</p>}{coupons.length ? <div className="checkout-coupons">{coupons.map((coupon) => {
        const selected = cart?.customerCouponId === coupon.id;
        const unavailable = couponUnavailableReason(coupon, items, currency);
        return <button type="button" key={coupon.id} className={selected ? "selected" : ""} disabled={working || (!!unavailable && !selected)} onClick={async () => {
          if (!selected && couponUnavailableReason(coupon, items, currency)) return;
          setError(""); try { await selectCoupon(selected ? null : coupon.id); } catch (e) { setError((e as Error).message); }
        }}><span><strong>{coupon.name}</strong><small>{money(coupon.discountAmount, coupon.currency)} 할인 · {coupon.minimumOrderAmount > 0 ? `${money(coupon.minimumOrderAmount, coupon.currency)} 이상 구매 시` : "최소 구매 금액 없음"}</small>{unavailable && <small>{unavailable}</small>}</span><span>{selected ? "선택됨 · 해제" : unavailable ? "사용 불가" : "선택"}</span></button>;
      })}</div> : !couponError && <p className="order-note">사용할 수 있는 쿠폰이 없어요.</p>}</section>}
    </div><aside className="order-summary"><h2>주문 금액</h2>{calculating ? <p className="order-note" role="status">금액을 계산하고 있어요.</p> : totals ? <dl>{totals.totals.filter((line) => line.module !== "total" && line.code !== "order.total.total" && line.code !== "total").map((line, i) => <div key={`${line.code}-${i}`}><dt>{orderTotalLabel(line)}</dt><dd>{line.total}</dd></div>)}<div className="order-grand-total"><dt>총 주문 금액</dt><dd>{totals.total}</dd></div></dl> : <><dl><div><dt>상품 합계</dt><dd>{cart?.displaySubTotal}</dd></div></dl><p className="order-note">{virtual ? "주문 금액을 확인하고 있어요." : quoting ? "배송비를 계산하고 있어요." : "배송 정보를 입력하면 주문 금액이 자동으로 계산됩니다."}</p></>}<p className="order-note">통화 · {currency === "KRW" ? "원화" : currency}</p><label className="checkout-agreement"><input type="checkbox" checked={agreement} onChange={(e) => setAgreement(e.target.checked)} disabled={working || !totals} /><span>주문 상품, 배송지, 주문 금액을 확인했으며 주문에 동의합니다.</span></label><button type="submit" className="continue-shopping" disabled={!!selectedCouponUnavailable || uncertain || !zonesReady || !!zoneError || working || calculating || !shippingReady || !totals || amount === null || !payment || !agreement}>{submitting ? "주문을 접수하고 있어요…" : "주문 접수하기"}<ArrowRight size={16} /></button>{selectedCouponUnavailable && <p className="order-error" role="alert">선택한 쿠폰을 사용할 수 없어요. 쿠폰 선택을 해제하거나 구매 조건을 확인해 주세요.</p>}{error && <p role="alert" className="order-error">{error}</p>}{totals && amount === null && <p className="order-error" role="alert">최종 금액을 확인하지 못했어요. 상점에 문의해 주세요.</p>}{!virtual && error && !shippingReady && !quoting && <button className="cart-keep-shopping" type="button" disabled={working} onClick={() => setReload((n) => n + 1)}>주문 금액 다시 확인하기</button>}{shippingReady && !totals && !calculating && <button className="cart-keep-shopping" type="button" onClick={() => setReload((n) => n + 1)}>금액 다시 확인하기</button>}</aside></form>
  </>}</main><StoreFooter /></div>;
}
