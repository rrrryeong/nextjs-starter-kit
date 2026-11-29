"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, cartPath, shopApi, type Cart, type Customer, type ShopSettings, type Store } from "@/lib/shopizer";

type ShopContext = {
  cart: Cart | null; customer: Customer | null; store: Store | null; settings: ShopSettings | null;
  ready: boolean; busy: boolean; error: string; clearError: () => void;
  addItem: (sku: string, quantity?: number, attributes?: number[]) => Promise<void>;
  changeItem: (sku: string, quantity: number) => Promise<void>;
  applyPromo: (code: string) => Promise<void>;
  refreshCart: () => Promise<void>; refreshCustomer: () => Promise<void>;
  refreshStore: () => Promise<void>; logout: () => Promise<void>; completeOrder: () => void;
  lockCart: () => boolean; unlockCart: () => void;
};
const Context = createContext<ShopContext | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [store, setStore] = useState<Store | null>(null);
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
  const refreshStore = useCallback(async () => {
    const config = await shopApi<ShopSettings>("settings"); setSettings(config);
    const merchant = await shopApi<Store>(`store/${encodeURIComponent(config.store)}`); setStore(merchant);
  }, []);
  const refreshCart = useCallback(async () => {
    let code = currentCart.current?.code;
    if (!code) { try { code = localStorage.getItem(storageKey.current) || undefined; } catch { /* optional storage */ } }
    if (!code) { cartRestored.current = true; return; }
    try { const next = await shopApi<Cart>(cartPath(code)); saveCart(next.order ? null : next); cartRestored.current = true; }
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
        const loads = await Promise.allSettled([shopApi<Store>(`store/${encodeURIComponent(config.value.store)}`), code ? shopApi<Cart>(cartPath(code)) : Promise.resolve(null)]);
        if (!active) return;
        if (loads[0].status === "fulfilled") setStore(loads[0].value); else setError(loads[0].reason.message);
        if (loads[1].status === "fulfilled") { saveCart(loads[1].value?.order ? null : loads[1].value); cartRestored.current = true; }
        else if (loads[1].reason instanceof ApiError && loads[1].reason.status === 404) { saveCart(null); cartRestored.current = true; }
        else setError(loads[1].reason.message);
      } else setError(config.reason.message);
      setReady(true);
    }
    void initialize(); return () => { active = false; };
  }, [saveCart]);

  async function mutate(action: () => Promise<Cart>) {
    if (lock.current) throw new Error("이전 요청을 처리 중이에요.");
    lock.current = true; setBusy(true); setError("");
    try { saveCart(await action()); }
    catch (e) { setError(e instanceof Error ? e.message : "장바구니를 변경하지 못했어요."); throw e; }
    finally { lock.current = false; setBusy(false); }
  }
  const addItem = (sku: string, quantity = 1, attributes: number[] = []) => mutate(async () => {
    if (!cartRestored.current) await refreshCart();
    const current = currentCart.current;
    const existing = current?.products.find((p) => p.sku === sku);
    if (existing && (attributes.length || existing.cartItemattributes?.length)) throw new Error("이미 담긴 옵션 상품이에요. 수량은 장바구니에서 변경해 주세요. 다른 옵션을 담으려면 기존 상품을 먼저 삭제해 주세요.");
    return shopApi<Cart>(current ? cartPath(current.code) : "cart", { method: current ? "PUT" : "POST", body: JSON.stringify({ product: sku, quantity: (existing?.quantity || 0) + quantity, attributes: attributes.map((id) => ({ id })) }) });
  });
  const changeItem = (sku: string, quantity: number) => mutate(() => {
    if (!currentCart.current) throw new Error("장바구니를 다시 확인해 주세요.");
    return shopApi<Cart>(cartPath(currentCart.current.code), { method: "PUT", body: JSON.stringify({ product: sku, quantity: Math.max(0, quantity) }) });
  });
  const applyPromo = (code: string) => mutate(() => {
    if (!currentCart.current) throw new Error("장바구니에 상품을 먼저 담아 주세요.");
    return shopApi<Cart>(`${cartPath(currentCart.current.code)}/promo/${encodeURIComponent(code.trim())}`, { method: "POST" });
  });
  async function logout() { await shopApi("session", { method: "DELETE" }); setCustomer(null); }
  function lockCart() { if (lock.current) return false; lock.current = true; setBusy(true); return true; }
  function unlockCart() { lock.current = false; setBusy(false); }

  return <Context.Provider value={{ cart, customer, store, settings, ready, busy, error, clearError: () => setError(""), addItem, changeItem, applyPromo, refreshCart, refreshCustomer, refreshStore, logout, lockCart, unlockCart, completeOrder: () => saveCart(null) }}>{children}</Context.Provider>;
}
export function useShop() { const shop = useContext(Context); if (!shop) throw new Error("ShopProvider is required"); return shop; }
