import type { Address, Zone } from "@/lib/shopizer";

type DeliveryFieldsProps = {
  address: Required<Address>;
  zones: Zone[];
  disabled: boolean;
  requireRegion?: boolean;
  onChange: (field: Exclude<keyof Address, "country">, value: string) => void;
};

export function DeliveryFields({ address, zones, disabled, requireRegion = false, onChange }: DeliveryFieldsProps) {
  return (
    <div className="delivery-fields">
      <label>
        성
        <input name="lastName" autoComplete="shipping family-name" required maxLength={50}
          value={address.lastName} onChange={(e) => onChange("lastName", e.target.value)} disabled={disabled} />
      </label>
      <label>
        이름
        <input name="firstName" autoComplete="shipping given-name" required maxLength={50}
          value={address.firstName} onChange={(e) => onChange("firstName", e.target.value)} disabled={disabled} />
      </label>
      <label>
        연락처
        <input name="phone" type="tel" autoComplete="shipping tel" required maxLength={25}
          value={address.phone} onChange={(e) => onChange("phone", e.target.value)} disabled={disabled} />
      </label>
      <label>
        도시
        <input name="city" autoComplete="shipping address-level2" required maxLength={100}
          value={address.city} onChange={(e) => onChange("city", e.target.value)} disabled={disabled} />
      </label>
      <label>
        시 / 도
        {zones.length ? (
          <select name="zone" autoComplete="shipping address-level1" required
            value={address.zone} onChange={(e) => onChange("zone", e.target.value)} disabled={disabled}>
            <option value="" disabled>지역 선택</option>
            {zones.map((zone) => <option key={zone.id} value={zone.code}>{zone.name}</option>)}
          </select>
        ) : (
          <input name="stateProvince" autoComplete="shipping address-level1" maxLength={100} required={requireRegion}
            value={address.stateProvince} onChange={(e) => onChange("stateProvince", e.target.value)} disabled={disabled} />
        )}
      </label>
      <label className="full-field">
        주소
        <input name="address" autoComplete="shipping street-address" required maxLength={200}
          value={address.address} onChange={(e) => onChange("address", e.target.value)} disabled={disabled} />
      </label>
      <label>
        우편번호
        <input name="postalCode" autoComplete="shipping postal-code" required maxLength={20}
          value={address.postalCode} onChange={(e) => onChange("postalCode", e.target.value)} disabled={disabled} />
      </label>
    </div>
  );
}
