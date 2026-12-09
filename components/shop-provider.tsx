"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, cartPath, couponUnavailableReason, shopApi, type Cart, type CartItem, type Customer, type CustomerCoupon, type CustomerDetails, type ShopSettings } from "@/lib/shopizer";

type ShopContext = {
  cart: Cart | null; customer: Customer | null; currency: string; settings: ShopSettings | null;
  ready: boolean; busy: boolean; error: string; clearError: () => void;
  addItem: (sku: string, quantity?: number, attributes?: number[]) => Promise<void>;
  changeItem: (item: CartItem, quantity: number) => Promise<void>;
  applyPromo: (code: string) => Promise<void>;
  selectCoupon: (id: string | null) => Promise<void>;
  refreshCart: () => Promise<void>; refreshCustomer: () => Promise<void>;
  updateCustomer: (id: number, details: CustomerDetails) => void;
  refreshSettings: () => Promise<void>; logout: () => Promise<void>; completeOrder: () => void;
  lockCart: () => boolean; unlockCart: () => void;
};
const Context = createContext<ShopContext | null>(null);

async function loadCart(code: string): Promise<Cart> {
  try { return await shopApi<Cart>(cartPath(code)); }
  catch (e) {
    if (e instanceof ApiError && ["COUPON_MINIMUM_NOT_MET", "COUPON_EXPIRED", "COUPON_NOT_AVAILABLE", "COUPON_CURRENCY_MISMATCH"].includes(e.code || "")) {
      return shopApi<Cart>(`auth/${cartPath(code)}/coupon`, { method: "DELETE" });
    }
    throw e;
  }
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const storageKey = useRef("ondo-shopizer-cart-DEFAULT");
  const currentCart = useRef<Cart | null>(null);
  const cartRestored = useRef(false);

  const saveCart = useCallback((next: Cart | null) => {
    currentCart.current = next; setCart(next);
    try { if (next?.code && !next.order) localStorage.setItem(storageKey.current, next.code); else localStorage.removeItem(storageKey.current); }
    catch { /* The current cart still works if storage is unavailable. */ }
  }, []);
  const refreshCustomer = useCallback(async () => {
    const session = await shopApi<{ customer: Customer | null }>("session"); setCustomer(session.customer);
  }, []);
  function updateCustomer(id: number, details: CustomerDetails) {
    setCustomer((current) => current?.id === id ? { ...current, ...details } : current);
  }
  const refreshSettings = useCallback(async () => {
    const config = await shopApi<ShopSettings>("settings"); setSettings(config);
  }, []);
  const refreshCart = useCallback(async () => {
    let code = currentCart.current?.code;
    if (!code) { try { code = localStorage.getItem(storageKey.current) || undefined; } catch { /* optional storage */ } }
    if (!code) { cartRestored.current = true; return; }
    try { const next = await loadCart(code); saveCart(next.order ? null : next); cartRestored.current = true; }
    catch (e) { if (e instanceof ApiError && e.status === 404) { saveCart(null); cartRestored.current = true; } else throw e; }
  }, [saveCart]);

  useEffect(() => {
    let active = true;
    async function initialize() {
      const results = await Promise.allSettled([shopApi<ShopSettings>("settings"), shopApi<{ customer: Customer | null }>("session")]);
      if (!active) return;
      const config = results[0]; const session = results[1];
      if (session.status === "fulfilled") setCustomer(session.value.customer);
      else setError(session.reason instanceof Error ? session.reason.message : "회원 정보를 불러오지 못했어요.");
      if (config.status === "fulfilled") {
        setSettings(config.value); storageKey.current = `ondo-shopizer-cart-${config.value.store}`;
        let code: string | null = null; try { code = localStorage.getItem(storageKey.current); } catch { /* optional storage */ }
        try {
          const restored = code ? await loadCart(code) : null;
          if (!active) return;
          saveCart(restored?.order ? null : restored); cartRestored.current = true;
        } catch (e) {
          if (!active) return;
          if (e instanceof ApiError && e.status === 404) { saveCart(null); cartRestored.current = true; }
          else setError(e instanceof Error ? e.message : "장바구니를 불러오지 못했어요.");
        }
      } else setError(config.reason.message);
      setReady(true);
    }
    void initialize(); return () => { active = false; };
  }, [saveCart]);

  async function mutate(action: () => Promise<Cart | null>) {
    if (lock.current) throw new Error("이전 요청을 처리 중이에요.");
    lock.current = true; setBusy(true); setError("");
    try { saveCart(await action()); }
    catch (e) { setError(e instanceof Error ? e.message : "장바구니를 변경하지 못했어요."); throw e; }
    finally { lock.current = false; setBusy(false); }
  }
  const addItem = (sku: string, quantity = 1, attributes: number[] = []) => mutate(async () => {
    if (!cartRestored.current) await refreshCart();
    const current = currentCart.current;
    const existing = current?.products.find((item) => {
      const selected = item.cartItemattributes || [];
      return item.sku === sku && selected.length === attributes.length
        && selected.every((attribute) => attributes.includes(attribute.productAttributeId));
    });
    return shopApi<Cart>(current ? cartPath(current.code) : "cart", { method: current ? "PUT" : "POST", body: JSON.stringify({ product: sku, quantity: (existing?.quantity || 0) + quantity, attributes: attributes.map((id) => ({ id })) }) });
  });
  const changeItem = ({ cartItemId, sku }: CartItem, quantity: number) => mutate(async () => {
    if (!currentCart.current) throw new Error("장바구니를 다시 확인해 주세요.");
    const current = currentCart.current;
    const nextQuantity = Math.max(0, quantity);
    if (current.customerCouponId) {
      const coupons = await shopApi<CustomerCoupon[]>("auth/customer/coupons");
      const selected = coupons.find((coupon) => coupon.id === current.customerCouponId);
      const projectedItems = current.products.map((item) => item.cartItemId === cartItemId
        ? { ...item, quantity: nextQuantity, subTotal: item.quantity > 0 ? item.subTotal / item.quantity * nextQuantity : 0 }
        : item);
      if (!selected || couponUnavailableReason(selected, projectedItems, settings?.currency || "KRW")) {
        const released = await shopApi<Cart>(`auth/${cartPath(current.code)}/coupon`, { method: "DELETE" });
        saveCart(released);
      }
    }
    try {
      return await shopApi<Cart>(cartPath(current.code), { method: "PUT", body: JSON.stringify({ product: sku, cartItemId, quantity: nextQuantity }) });
    } catch (e) {
      if (nextQuantity === 0 && e instanceof ApiError && e.status === 404) {
        try {
          const remaining = await loadCart(current.code);
          if (!remaining.products.some((item) => item.cartItemId === cartItemId)) return remaining;
        } catch (verificationError) {
          if (verificationError instanceof ApiError && verificationError.status === 404) return null;
        }
      }
      throw e;
    }
  });
  const applyPromo = (code: string) => mutate(() => {
    if (!currentCart.current) throw new Error("장바구니에 상품을 먼저 담아 주세요.");
    return shopApi<Cart>(`${cartPath(currentCart.current.code)}/promo/${encodeURIComponent(code.trim())}`, { method: "POST" });
  });
  const selectCoupon = (id: string | null) => mutate(async () => {
    if (!currentCart.current) throw new Error("장바구니에 상품을 먼저 담아 주세요.");
    const ownedCart = await shopApi<Cart>(`auth/customer/cart?cart=${encodeURIComponent(currentCart.current.code)}`);
    if (!ownedCart?.code) throw new Error("회원 장바구니를 확인하지 못했어요.");
    return shopApi<Cart>(`auth/${cartPath(ownedCart.code)}/coupon`, id
      ? { method: "PUT", body: JSON.stringify({ customerCouponId: id }) }
      : { method: "DELETE" });
  });
  async function logout() { await shopApi("session", { method: "DELETE" }); setCustomer(null); }
  function lockCart() { if (lock.current) return false; lock.current = true; setBusy(true); return true; }
  function unlockCart() { lock.current = false; setBusy(false); }

  return <Context.Provider value={{ cart, customer, currency: settings?.currency || "CAD", settings, ready, busy, error, clearError: () => setError(""), addItem, changeItem, applyPromo, selectCoupon, refreshCart, refreshCustomer, updateCustomer, refreshSettings, logout, lockCart, unlockCart, completeOrder: () => saveCart(null) }}>{children}</Context.Provider>;
}
export function useShop() { const shop = useContext(Context); if (!shop) throw new Error("ShopProvider is required"); return shop; }
