import { cookies } from "next/headers";
import { REVIEW_MAX_LENGTH, REVIEW_MIN_LENGTH, type ProductReviews, type Review } from "@/lib/shopizer";
import { AUTH_COOKIE, backendRequest, connectionError, proxyResponse, validOrigin } from "@/lib/shopizer-server";

type Context = { params: Promise<{ productId: string }> };
type BackendReview = {
  id: number; rating?: number | null; description?: string | null; date?: string | null;
  customer?: { id?: number; firstName?: string | null; lastName?: string | null } | null;
};
type Loaded = { ok: true; reviews: BackendReview[] } | { ok: false; response: Response };

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Shopizer returns the reviewer's full customer record (email, address). Only a masked name leaves this server.
function maskName(customer: BackendReview["customer"]) {
  const name = [customer?.lastName, customer?.firstName].map((part) => part?.trim()).filter(Boolean).join("");
  const chars = Array.from(name);
  if (!chars.length) return "회원";
  if (chars.length === 1) return "*";
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${"*".repeat(chars.length - 2)}${chars.at(-1)}`;
}

async function loadReviews(productId: string): Promise<Loaded> {
  const response = await backendRequest(`product/${productId}/reviews`);
  if (response.status === 404) return { ok: false, response: json({ message: "상품을 찾을 수 없어요." }, 404) };
  if (!response.ok) return { ok: false, response: await proxyResponse(response) };
  const data = await response.json().catch(() => null);
  return { ok: true, reviews: Array.isArray(data) ? data : [] };
}

// Returns the signed-in customer's id, null for guests, or a Response when the session cannot be checked.
async function currentCustomerId(): Promise<number | null | Response> {
  if (!(await cookies()).has(AUTH_COOKIE)) return null;
  const response = await backendRequest("auth/customer/profile");
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) return proxyResponse(response);
  const customer = await response.json();
  return typeof customer?.id === "number" ? customer.id : null;
}

function summarize(reviews: BackendReview[], customerId: number | null): ProductReviews {
  const list: Review[] = reviews
    .filter((review) => typeof review.id === "number")
    .map((review) => ({
      id: review.id,
      rating: Math.min(5, Math.max(0, Math.round(Number(review.rating) || 0))),
      content: review.description?.trim() || "",
      date: review.date || "",
      author: maskName(review.customer),
      mine: customerId !== null && review.customer?.id === customerId,
    }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const rated = list.filter((review) => review.rating > 0);
  const average = rated.length ? Math.round((rated.reduce((sum, review) => sum + review.rating, 0) / rated.length) * 10) / 10 : 0;
  return { reviews: list, count: list.length, average, signedIn: customerId !== null, reviewed: list.some((review) => review.mine) };
}

async function productIdFrom(context: Context) {
  const { productId } = await context.params;
  return /^\d{1,18}$/.test(productId) ? productId : null;
}

export async function GET(_request: Request, context: Context) {
  const productId = await productIdFrom(context);
  if (!productId) return json({ message: "상품을 찾을 수 없어요." }, 404);
  try {
    const [loaded, customerId] = await Promise.all([loadReviews(productId), currentCustomerId()]);
    if (!loaded.ok) return loaded.response;
    if (customerId instanceof Response) return customerId;
    return json(summarize(loaded.reviews, customerId));
  } catch { return connectionError(); }
}

export async function POST(request: Request, context: Context) {
  if (!validOrigin(request)) return json({ message: "잘못된 요청입니다." }, 403);
  const productId = await productIdFrom(context);
  if (!productId) return json({ message: "상품을 찾을 수 없어요." }, 404);
  if (!(await cookies()).has(AUTH_COOKIE)) return json({ message: "로그인 후 리뷰를 작성할 수 있어요." }, 401);

  const input = await request.json().catch(() => null);
  const rating = input?.rating;
  const content = typeof input?.content === "string" ? input.content.trim() : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json({ message: "별점을 1점에서 5점 사이로 선택해 주세요." }, 400);
  const length = Array.from(content).length;
  if (length < REVIEW_MIN_LENGTH || length > REVIEW_MAX_LENGTH) {
    return json({ message: `리뷰 내용을 ${REVIEW_MIN_LENGTH}자 이상 ${REVIEW_MAX_LENGTH}자 이하로 입력해 주세요.` }, 400);
  }

  try {
    // Shopizer takes customerId from the request body without checking the token, so it always comes from the session here.
    const customerId = await currentCustomerId();
    if (customerId instanceof Response) return customerId;
    if (customerId === null) return json({ message: "로그인이 만료됐어요. 다시 로그인해 주세요." }, 401);

    const existing = await loadReviews(productId);
    if (!existing.ok) return existing.response;
    if (existing.reviews.some((review) => review.customer?.id === customerId)) {
      return json({ message: "이 상품에는 이미 리뷰를 작성했어요." }, 409);
    }

    const response = await backendRequest(`auth/products/${productId}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: Number(productId), customerId, rating, description: content }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      if (/already exist/i.test(detail)) return json({ message: "이 상품에는 이미 리뷰를 작성했어요." }, 409);
      if (response.status === 401 || response.status === 403) return json({ message: "로그인이 만료됐어요. 다시 로그인해 주세요." }, 401);
      return json({ message: "리뷰를 저장하지 못했어요. 잠시 후 다시 시도해 주세요." }, 502);
    }

    const updated = await loadReviews(productId);
    if (!updated.ok) return updated.response;
    return json(summarize(updated.reviews, customerId), 201);
  } catch { return connectionError(); }
}
