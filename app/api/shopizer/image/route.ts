import { backendUrl } from "@/lib/shopizer-server";
export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("url");
  if (!path) return new Response(null, { status: 404 });
  try {
    const target = new URL(path, backendUrl());
    if (target.origin !== backendUrl().origin || target.username || target.password) return new Response(null, { status: 404 });
    const response = await fetch(target, { signal: AbortSignal.timeout(10000), redirect: "error" });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) return new Response(null, { status: 404 });
    return new Response(response.body, { headers: { "Content-Type": response.headers.get("content-type")!, "Cache-Control": "public, max-age=3600" } });
  } catch { return new Response(null, { status: 404 }); }
}
