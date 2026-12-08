export const DEFAULT_COUNTRY = "KR";
export type Image = { path?: string; imageUrl?: string; name?: string; imageName?: string };
export type Category = { id: number; code: string; description?: { name?: string }; children?: Category[] };
export type OptionValue = { id: number; name?: string; defaultValue?: boolean; sortOrder?: number; description?: string | { name?: string; description?: string }; price?: string };
export type ProductOption = { id: number; name: string; readOnly?: boolean; optionValues?: OptionValue[] };
export type Product = {
  id: number; sku: string; description?: { name?: string; description?: string };
  price: number; finalPrice?: string; originalPrice?: string; discounted?: boolean;
  image?: Image; images?: Image[]; categories?: Category[];
  available?: boolean; canBePurchased?: boolean; quantity: number;
  quantityOrderMinimum?: number; quantityOrderMaximum?: number;
  options?: ProductOption[]; productVirtual?: boolean;
};
export type CartItem = Product & {
  cartItemId: number;
  subTotal: number;
  displaySubTotal?: string;
  cartItemattributes?: { id: number; productAttributeId: number; option?: { name: string }; optionValue?: { name: string } }[];
};
export type Cart = { code: string; products: CartItem[]; quantity: number; subtotal: number; total: number; displaySubTotal?: string; displayTotal?: string; promoCode?: string; customerCouponId?: string | null; order?: number };
export type Address = { firstName: string; lastName: string; address: string; city: string; postalCode: string; country: string; zone?: string; stateProvince?: string; phone: string };
export type ApiAddress = { [Key in keyof Address]?: string | null };
export type Customer = { id: number; firstName: string; lastName: string; emailAddress: string; billing?: ApiAddress | null; delivery?: ApiAddress | null };
export type CustomerDetails = Partial<Pick<Customer, "firstName" | "lastName" | "billing" | "delivery">>;
export type CustomerCoupon = { id: string; code: string; name: string; discountAmount: number; minimumOrderAmount: number; currency: string; issuedAt: string; expiresAt: string | null; status: "AVAILABLE" | "RESERVED" | "USED" | "EXPIRED" };
export type Zone = { id: number; code: string; name: string };
export type Country = { code: string; name: string };
export type TotalLine = { code: string; module?: string; title: string; value: number; total: string; text?: string };
export type OrderTotals = { total: string; subTotal: string; taxTotal: string; totals: TotalLine[] };
export type ShippingOption = { shippingQuoteOptionId: number; optionName?: string; description?: string; optionPriceText?: string; optionPrice: number; note?: string };
export type Shipping = {
  freeShipping: boolean;
  shippingQuote?: boolean;
  shippingModule?: string;
  shippingText?: string;
  shippingOptions?: ShippingOption[];
  selectedShippingOption?: ShippingOption;
};
export type PaymentMethod = { module: string; type: string; label: string };
export type ShopSettings = { store: string; currency: string; language: string; paymentMethods: PaymentMethod[] };
export type Order = {
  id: number;
  datePurchased: string;
  orderStatus: string;
  total: { value?: number; text?: string };
  currency: string;
  products?: {
    id: number;
    productName?: string;
    sku?: string;
    orderedQuantity?: number;
    attributes?: { attributeName: string; attributeValue: string }[];
  }[];
};
export const REVIEW_MIN_LENGTH = 10;
export const REVIEW_MAX_LENGTH = 1000;
export type Review = { id: number; rating: number; content: string; date: string; author: string; mine: boolean };
export type ProductReviews = { reviews: Review[]; count: number; average: number; signedIn: boolean; reviewed: boolean };
export type Confirmation ={ id: number; total: { grandTotal: string; totals: TotalLine[] }; payment: string; shipping: string };

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); }
}
export async function shopApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try { response = await fetch(`/api/shopizer/${path}`, { ...init, cache: "no-store", headers: { "Content-Type": "application/json", ...init.headers } }); }
  catch { throw new ApiError("연결을 확인한 뒤 다시 시도해 주세요.", 0); }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const couponMessages: Record<string, string> = {
      COUPON_MINIMUM_NOT_MET: "쿠폰의 최소 구매 금액을 충족하지 못했어요. 쿠폰 선택을 해제하거나 수량을 확인해 주세요.",
      COUPON_EXPIRED: "쿠폰 사용 기간이 만료됐어요.",
      COUPON_NOT_AVAILABLE: "현재 사용할 수 없는 쿠폰이에요.",
      COUPON_CURRENCY_MISMATCH: "주문 통화가 달라 쿠폰을 사용할 수 없어요.",
      COUPON_PROMO_CONFLICT: "다른 할인이 적용되어 쿠폰을 사용할 수 없어요.",
      CART_ALREADY_ORDERED: "이미 주문이 접수된 장바구니예요. 주문 내역을 확인해 주세요.",
    };
    const code = data?.code || Object.keys(couponMessages).find((key) => typeof data?.message === "string" && data.message.includes(key));
    const fallback = response.status === 401 ? "로그인 정보를 확인해 주세요." : response.status === 404 ? "요청한 정보를 찾을 수 없어요." : "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
    const message = couponMessages[code] || (response.status === 401 ? "이메일과 비밀번호를 확인해 주세요. 세션이 만료되었다면 다시 로그인해 주세요." : response.status === 409 && path === "session" ? "이미 가입된 이메일이에요. 로그인하거나 다른 이메일로 가입해 주세요." : data?.message || fallback);
    throw new ApiError(message, response.status, code);
  }
  return data as T;
}
export const productName = (p: Product) => p.description?.name || p.sku;
export const selectableOptions = (p: Product) => (p.options || []).filter((option) => !option.readOnly && option.optionValues?.length);
export const optionName = (value: OptionValue) => value.name || (typeof value.description === "object" ? value.description.name : value.description) || String(value.id);
export const money = (value: number, currency = "CAD") => new Intl.NumberFormat("ko-KR", { style: "currency", currency }).format(value);
export const productPrice = (p: Product, currency: string) => p.finalPrice || money(p.price, currency);
export const imageUrl = (image?: Image) => {
  const path = image?.imageUrl || image?.path;
  return path ? `/api/shopizer/image?url=${encodeURIComponent(path)}` : "/product-placeholder.svg";
};
export const photo = (id: string, width = 700) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;
export const cartPath = (code: string) => `cart/${encodeURIComponent(code)}`;
export function normalizeAddress(value?: ApiAddress | null): Required<Address> {
  return {
    firstName: value?.firstName ?? "",
    lastName: value?.lastName ?? "",
    address: value?.address ?? "",
    city: value?.city ?? "",
    postalCode: value?.postalCode ?? "",
    country: value?.country ?? "",
    zone: value?.zone ?? "",
    stateProvince: value?.stateProvince ?? "",
    phone: value?.phone ?? "",
  };
}
export function customerDeliveryAddress(customer: Customer | null): Required<Address> {
  const saved = normalizeAddress(customer?.delivery || customer?.billing);
  const domestic = saved.country === DEFAULT_COUNTRY;
  return {
    ...saved,
    firstName: saved.firstName || customer?.firstName || "",
    lastName: saved.lastName || customer?.lastName || "",
    country: DEFAULT_COUNTRY,
    zone: domestic ? saved.zone : "",
    stateProvince: domestic ? saved.stateProvince : "",
  };
}
export function flattenCategories(categories: Category[]): Category[] { return categories.flatMap((c) => [c, ...flattenCategories(c.children || [])]); }
export function numericTotal(totals: OrderTotals): number | null {
  const total = totals.totals.find((line) => line.module === "total" || line.code.toLowerCase() === "total" || line.code === "order.total.total");
  return total && Number.isFinite(Number(total.value)) ? Number(total.value) : null;
}

export function orderTotalLabel(line: TotalLine): string {
  const labels: Record<string, string> = {
    rebate: "할인 금액", discount: "할인 금액", subtotal: "소계",
    shipping: "배송비", handling: "취급 수수료", tax: "세금", total: "총 주문 금액",
  };
  const code = line.code.toLowerCase().split(".").at(-1) || "";
  return labels[code] || labels[line.module?.toLowerCase() || ""] || labels[line.title.trim().toLowerCase()] || line.title;
}

export function couponLastValidDate(expiresAt: string): string {
  // The API stores the first instant when the coupon can no longer be used.
  return new Date(Date.parse(expiresAt) - 1).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
}

export function couponUnavailableReason(coupon: CustomerCoupon, items: CartItem[], currency: string, now = Date.now()): string | null {
  if (coupon.status !== "AVAILABLE") return ({ RESERVED: "사용 중", USED: "사용 완료", EXPIRED: "기간 만료" })[coupon.status];
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= now) return "기간 만료";
  if (coupon.currency !== currency) return "주문 통화가 달라 사용할 수 없어요";
  const subtotal = items.reduce((sum, item) => sum + Number(item.subTotal), 0);
  if (!Number.isFinite(subtotal)) return "상품 금액 확인 중";
  if (subtotal < coupon.minimumOrderAmount) return `${money(coupon.minimumOrderAmount, currency)} 이상 구매 시 사용 가능`;
  if (subtotal <= 0) return "구매할 상품이 없어요";
  return null;
}
