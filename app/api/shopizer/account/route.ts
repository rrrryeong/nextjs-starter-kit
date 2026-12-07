import { cookies } from "next/headers";
import { DEFAULT_COUNTRY, type Customer, type Zone } from "@/lib/shopizer";
import { AUTH_COOKIE, backendRequest, connectionError, proxyResponse, validOrigin } from "@/lib/shopizer-server";

function text(input: Record<string, unknown>, field: string, maxLength: number) {
  const raw = input[field];
  const value = typeof raw === "string" ? raw.trim() : "";
  return value.length <= maxLength ? value : "";
}

const jsonHeaders = { "Content-Type": "application/json" };

export async function PATCH(request: Request) {
  if (!validOrigin(request)) return Response.json({ message: "잘못된 요청입니다." }, { status: 403 });
  if (!(await cookies()).has(AUTH_COOKIE)) return Response.json({ message: "다시 로그인해 주세요." }, { status: 401 });

  const input = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return Response.json({ message: "입력 정보를 확인해 주세요." }, { status: 400 });
  }
  const firstName = text(input, "firstName", 50);
  const lastName = text(input, "lastName", 50);
  if (!firstName || !lastName) {
    return Response.json({ message: "성과 이름을 각각 50자 이내로 입력해 주세요." }, { status: 400 });
  }

  try {
    if (input.section === "profile") {
      // Shopizer reads the member name from billing and replaces billing on this endpoint.
      const profile = await backendRequest("auth/customer/profile");
      if (!profile.ok) return proxyResponse(profile);
      const customer: Customer = await profile.json();
      const billing = { ...customer.billing, firstName, lastName };
      const response = await backendRequest("auth/customer/", {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify({ firstName, lastName, emailAddress: customer.emailAddress, billing }),
      });
      if (!response.ok) return proxyResponse(response);
      return Response.json({ firstName, lastName, billing });
    }

    if (input.section === "delivery") {
      const address = text(input, "address", 200);
      const city = text(input, "city", 100);
      const postalCode = text(input, "postalCode", 20);
      const phone = text(input, "phone", 25);
      if (!address || !city || !postalCode || !phone) {
        return Response.json({ message: "연락처, 도시, 주소와 우편번호를 확인해 주세요." }, { status: 400 });
      }
      const zone = text(input, "zone", 100);
      const zonesResponse = await backendRequest("zones", {}, new URLSearchParams({ code: DEFAULT_COUNTRY }));
      if (!zonesResponse.ok) return proxyResponse(zonesResponse);
      const zones: Zone[] = await zonesResponse.json();
      const stateProvince = text(input, "stateProvince", 100);
      if (zones.length ? !zones.some((item) => item.code === zone) : !stateProvince) {
        return Response.json({ message: "시 / 도를 확인해 주세요." }, { status: 400 });
      }
      const delivery = {
        firstName, lastName, address, city, postalCode, phone,
        country: DEFAULT_COUNTRY,
        countryCode: DEFAULT_COUNTRY,
        zone: zones.length ? zone : "",
        stateProvince: zones.length ? "" : stateProvince,
      };
      const response = await backendRequest("auth/customer/address", {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify({ delivery }),
      });
      if (!response.ok) return proxyResponse(response);
      return Response.json({ delivery });
    }

    return Response.json({ message: "수정할 항목을 확인해 주세요." }, { status: 400 });
  } catch {
    return connectionError();
  }
}
