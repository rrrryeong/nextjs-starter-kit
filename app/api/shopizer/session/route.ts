import { cookies } from "next/headers";
import { DEFAULT_COUNTRY } from "@/lib/shopizer";
import { AUTH_COOKIE, backendRequest, connectionError, proxyResponse, shopLanguage, storeCode, validOrigin } from "@/lib/shopizer-server";
export async function GET() {
  if (!(await cookies()).has(AUTH_COOKIE)) return Response.json({ customer: null });
  try {
    const response = await backendRequest("auth/customer/profile");
    if (response.status === 401 || response.status === 403) { (await cookies()).delete(AUTH_COOKIE); return Response.json({ customer: null }); }
    if (!response.ok) return proxyResponse(response);
    return Response.json({ customer: await response.json() }, { headers: { "Cache-Control": "no-store" } });
  } catch { return connectionError(); }
}
export async function POST(request: Request) {
  if (!validOrigin(request)) return Response.json({ message: "잘못된 요청입니다." }, { status: 403 });
  let input;
  try { input = await request.json(); } catch { return Response.json({ message: "입력 정보를 확인해 주세요." }, { status: 400 }); }
  const register = input.action === "register";
  if (typeof input.email !== "string" || typeof input.password !== "string" || !input.email.trim() || !input.password) return Response.json({ message: "이메일과 비밀번호를 입력해 주세요." }, { status: 400 });
  const payload = register ? { firstName: input.firstName, lastName: input.lastName, emailAddress: input.email.trim(), password: input.password, repeatPassword: input.repeatPassword, billing: { country: DEFAULT_COUNTRY }, storeCode: storeCode(), language: shopLanguage() } : { username: input.email.trim(), password: input.password };
  try {
    const response = await backendRequest(register ? "customer/register" : "customer/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (!response.ok) return proxyResponse(response);
    const auth = await response.json();
    if (!auth.token) return Response.json({ message: "로그인 세션을 생성하지 못했어요." }, { status: 502 });
    (await cookies()).set(AUTH_COOKIE, auth.token, { httpOnly: true, sameSite: "lax", secure: new URL(request.url).protocol === "https:", path: "/", maxAge: 60 * 60 * 24 });
    const welcomeCoupons = register ? auth.welcomeCoupons ?? (auth.welcomeCoupon ? [auth.welcomeCoupon] : []) : [];
    return Response.json({ success: true, welcomeCoupon: welcomeCoupons[0] ?? null, welcomeCoupons });
  } catch { return connectionError(); }
}
export async function DELETE(request: Request) {
  if (!validOrigin(request)) return Response.json({ message: "잘못된 요청입니다." }, { status: 403 });
  (await cookies()).delete(AUTH_COOKIE); return Response.json({ success: true });
}
