import { backendRequest, connectionError, proxyResponse, validOrigin } from "@/lib/shopizer-server";
const routes: [string, RegExp][] = [
  ["GET", /^(products|product\/\d+|category|country|zones|config)$/],
  ["GET", /^cart\/[A-Za-z0-9_-]+(\/total)?$/], ["POST", /^cart$/], ["PUT", /^cart\/[A-Za-z0-9_-]+$/],
  ["POST", /^cart\/[A-Za-z0-9_-]+\/(shipping|checkout|promo\/[^/]+)$/], ["GET", /^auth\/orders(\/\d+)?$/],
  ["POST", /^auth\/cart\/[A-Za-z0-9_-]+\/checkout$/], ["PATCH", /^auth\/customer\/address$/],
  ["GET", /^auth\/customer\/cart$/],
  ["GET", /^auth\/customer\/coupons$/], ["PUT", /^auth\/cart\/[A-Za-z0-9_-]+\/coupon$/], ["DELETE", /^auth\/cart\/[A-Za-z0-9_-]+\/coupon$/],
];
async function handle(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params; const resource = path.join("/");
  if (!routes.some(([method, pattern]) => method === request.method && pattern.test(resource))) return Response.json({ message: "지원하지 않는 요청입니다." }, { status: 404 });
  if (request.method !== "GET" && !validOrigin(request)) return Response.json({ message: "잘못된 요청입니다." }, { status: 403 });
  try {
    if (request.method === "GET" && /^product\/\d+$/.test(resource)) {
      const response = await backendRequest("products", {}, new URLSearchParams({ productIds: path[1], count: "1" }), "v2");
      if (!response.ok) return proxyResponse(response);
      const result = await response.json();
      const product = result.products?.find((p: { id: number }) => String(p.id) === path[1]);
      return product ? Response.json(product) : Response.json({ message: "상품을 찾을 수 없어요." }, { status: 404 });
    }
    const body = request.method === "GET" ? undefined : await request.text();
    return proxyResponse(await backendRequest(path.map(encodeURIComponent).join("/"), { method: request.method, body, headers: body ? { "Content-Type": "application/json" } : {} }, new URL(request.url).searchParams));
  } catch { return connectionError(); }
}
export const GET = handle; export const POST = handle; export const PUT = handle; export const PATCH = handle; export const DELETE = handle;
