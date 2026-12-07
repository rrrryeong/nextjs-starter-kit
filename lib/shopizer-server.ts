import "server-only";
import { cookies } from "next/headers";
export const AUTH_COOKIE = "ondo-shopizer-session";
export const storeCode = () => process.env.SHOPIZER_STORE || "DEFAULT";
export const shopLanguage = () => process.env.SHOPIZER_LANGUAGE || "ko";
export const backendUrl = () => new URL(process.env.SHOPIZER_API_URL || "http://localhost:8080");
export function validOrigin(request: Request) { const origin = request.headers.get("origin"); return !origin || origin === new URL(request.url).origin; }
export async function backendRequest(path: string, init: RequestInit = {}, query?: URLSearchParams, version = "v1") {
  const url = new URL(`/api/${version}/${path}`, backendUrl());
  if (query) query.forEach((v, k) => url.searchParams.append(k, v));
  url.searchParams.set("store", storeCode()); url.searchParams.set("lang", shopLanguage());
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  const headers = new Headers(init.headers); headers.set("Accept", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(url, { ...init, headers, cache: "no-store", signal: AbortSignal.timeout(15000) });
}
export async function proxyResponse(response: Response) {
  const body = await response.text();
  return new Response(body || null, { status: response.status, headers: { "Content-Type": response.headers.get("Content-Type") || "application/json", "Cache-Control": "no-store" } });
}
export function connectionError() { return Response.json({ message: "상점에 연결할 수 없어요. 잠시 후 다시 시도해 주세요." }, { status: 502 }); }
