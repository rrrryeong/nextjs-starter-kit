"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MapPin, UserRound } from "lucide-react";
import { DeliveryFields } from "@/components/delivery-fields";
import { useShop } from "@/components/shop-provider";
import { customerDeliveryAddress, DEFAULT_COUNTRY, shopApi, type Customer, type CustomerDetails, type Zone } from "@/lib/shopizer";

type Section = "profile" | "delivery";

export function AccountDetails({ customer }: { customer: Customer }) {
  const { updateCustomer } = useShop();
  const [editing, setEditing] = useState<Section | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Section | null>(null);
  const [address, setAddress] = useState(() => customerDeliveryAddress(customer));
  const [zones, setZones] = useState<Zone[] | null>(null);
  const [zoneError, setZoneError] = useState("");
  const [zoneRetry, setZoneRetry] = useState(0);

  useEffect(() => {
    if (editing !== "delivery") return;
    const controller = new AbortController();
    shopApi<Zone[]>(`zones?code=${DEFAULT_COUNTRY}`, { signal: controller.signal })
      .then((items) => { if (!controller.signal.aborted) setZones(items); })
      .catch(() => { if (!controller.signal.aborted) setZoneError("지역 목록을 불러오지 못했어요."); });
    return () => controller.abort();
  }, [editing, zoneRetry]);

  function edit(section: Section | null) {
    setEditing(section);
    setError("");
    setSaved(null);
    if (section === "delivery") {
      setAddress(customerDeliveryAddress(customer));
      setZones(null);
      setZoneError("");
    }
  }

  async function save(event: FormEvent<HTMLFormElement>, section: Section) {
    event.preventDefault();
    if (saving || (section === "delivery" && !zones)) return;
    const data = new FormData(event.currentTarget);
    const fields = section === "delivery" ? address : { firstName: data.get("firstName"), lastName: data.get("lastName") };
    setSaving(true);
    setError("");
    try {
      const details = await shopApi<CustomerDetails>("account", {
        method: "PATCH",
        body: JSON.stringify({ section, ...fields }),
      });
      updateCustomer(customer.id, details);
      setEditing(null);
      setSaved(section);
    } catch (e) {
      setError(e instanceof Error ? e.message : "변경 사항을 저장하지 못했어요.");
    } finally {
      setSaving(false);
    }
  }

  const delivery = customer.delivery?.address ? customer.delivery : null;

  return (
    <div className="account-details">
      <section className="order-section" aria-labelledby="account-profile-heading">
        <h2 id="account-profile-heading"><UserRound size={20} /> 회원정보</h2>
        {editing === "profile" ? (
          <form className="account-fields" onSubmit={(event) => void save(event, "profile")}>
            <div className="name-fields">
              <label>성<input name="lastName" autoComplete="family-name" defaultValue={customer.lastName} required maxLength={50} disabled={saving} /></label>
              <label>이름<input name="firstName" autoComplete="given-name" defaultValue={customer.firstName} required maxLength={50} disabled={saving} /></label>
            </div>
            {error && <p className="order-error" role="alert">{error}</p>}
            <div className="account-edit-actions">
              <button type="submit" className="order-outline" disabled={saving}>{saving ? "저장 중…" : "회원정보 저장"}</button>
              <button type="button" className="order-outline" disabled={saving} onClick={() => edit(null)}>취소</button>
            </div>
          </form>
        ) : (
          <>
            <p>{[customer.lastName, customer.firstName].filter(Boolean).join(" ")}</p>
            <button type="button" className="order-outline" disabled={saving} onClick={() => edit("profile")}>회원정보 수정</button>
          </>
        )}
        {saved === "profile" && <p className="account-saved" role="status">회원정보를 저장했어요.</p>}
      </section>

      <section className="order-section" aria-labelledby="account-delivery-heading">
        <h2 id="account-delivery-heading"><MapPin size={20} /> 기본 배송지</h2>
        {editing === "delivery" ? (
          <form onSubmit={(event) => void save(event, "delivery")}>
            {zones ? (
              <DeliveryFields
                address={{ ...address, zone: zones.some((zone) => zone.code === address.zone) ? address.zone : "" }}
                zones={zones}
                disabled={saving}
                requireRegion
                onChange={(field, value) => setAddress((current) => ({ ...current, [field]: value }))}
              />
            ) : zoneError ? (
              <div className="store-inline-alert" role="alert">
                {zoneError}
                <button type="button" onClick={() => { setZoneError(""); setZoneRetry((value) => value + 1); }}>다시 시도</button>
              </div>
            ) : <p className="order-note" role="status">지역 목록을 불러오고 있어요.</p>}
            {error && <p className="order-error" role="alert">{error}</p>}
            <div className="account-edit-actions">
              <button type="submit" className="order-outline" disabled={saving || !zones}>{saving ? "저장 중…" : "배송지 저장"}</button>
              <button type="button" className="order-outline" disabled={saving} onClick={() => edit(null)}>취소</button>
            </div>
          </form>
        ) : (
          <>
            {delivery ? (
              <div className="account-delivery-summary">
                <p>{[delivery.lastName, delivery.firstName, delivery.phone].filter(Boolean).join(" ")}</p>
                <p>{[delivery.postalCode, delivery.stateProvince, delivery.city, delivery.address].filter(Boolean).join(" ")}</p>
              </div>
            ) : <p className="order-note">저장된 기본 배송지가 없어요.</p>}
            <button type="button" className="order-outline" disabled={saving} onClick={() => edit("delivery")}>
              {delivery ? "배송지 수정" : "배송지 등록"}
            </button>
          </>
        )}
        {saved === "delivery" && <p className="account-saved" role="status">기본 배송지를 저장했어요.</p>}
      </section>
    </div>
  );
}
