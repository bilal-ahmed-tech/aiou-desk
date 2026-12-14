import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field, controlProps } from "@/components/ui/field";
import { PROVINCES, districtsInProvince, getDistrict } from "@/data/districts";
import { tehsilsForDistrict } from "@/data/tehsils";
import type { Errors } from "@/lib/enrolment";

export interface LocationValue {
  provinceCode: string;
  districtCode: string;
  tehsil: string;
}

const PROVINCE_ITEMS = PROVINCES.map((province) => ({
  value: province.code,
  label: province.name,
}));

/**
 * Province → District → Tehsil. All three are required. When the dataset has a
 * tehsil list for the chosen district it is a select; otherwise a free-text box.
 * Changing the province clears the district and tehsil; changing the district
 * clears the tehsil — the caller applies the patch.
 */
export function LocationFields({
  value,
  errors,
  idPrefix,
  onChange,
}: {
  value: LocationValue;
  errors: Errors;
  /** Distinct ids when the same fields appear twice on a page (e.g. "s-"). */
  idPrefix?: string;
  onChange: (patch: Partial<LocationValue>) => void;
}) {
  const prefix = idPrefix ?? "";
  const provinceItems = PROVINCE_ITEMS;
  const districtItems = districtsInProvince(value.provinceCode).map((district) => ({
    value: district.code,
    label: district.name,
  }));
  const tehsilItems = tehsilsForDistrict(value.districtCode).map((tehsil) => ({
    value: tehsil,
    label: tehsil,
  }));
  const hasTehsilList = tehsilItems.length > 0;
  const district = getDistrict(value.districtCode);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Province" htmlFor={`${prefix}provinceCode`} error={errors.provinceCode} required>
        <Select
          items={provinceItems}
          value={value.provinceCode === "" ? null : value.provinceCode}
          onValueChange={(next) =>
            onChange({
              provinceCode: next ?? "",
              districtCode: "",
              tehsil: "",
            })
          }
        >
          <SelectTrigger
            {...controlProps(`${prefix}provinceCode`, errors.provinceCode, true)}
            className="w-full"
          >
            <SelectValue placeholder="Choose a province" />
          </SelectTrigger>
          <SelectContent>
            {PROVINCES.map((province) => (
              <SelectItem key={province.code} value={province.code}>
                {province.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="District" htmlFor={`${prefix}districtCode`} error={errors.districtCode} required>
        <Select
          items={districtItems}
          value={value.districtCode === "" ? null : value.districtCode}
          disabled={value.provinceCode === ""}
          onValueChange={(next) =>
            onChange({ districtCode: next ?? "", tehsil: "" })
          }
        >
          <SelectTrigger
            {...controlProps(`${prefix}districtCode`, errors.districtCode, true)}
            className="w-full"
          >
            <SelectValue
              placeholder={value.provinceCode === "" ? "Choose a province first" : "Choose a district"}
            />
          </SelectTrigger>
          <SelectContent>
            {districtItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {hasTehsilList ? (
        <Field
          label="Tehsil"
          htmlFor={`${prefix}tehsil`}
          error={errors.tehsil}
          hint={
            district === undefined
              ? undefined
              : `Tehsils of ${district.name}. Pick the closest one.`
          }
          required
        >
          <Select
            items={tehsilItems}
            value={value.tehsil === "" ? null : value.tehsil}
            disabled={value.districtCode === ""}
            onValueChange={(next) => onChange({ tehsil: next ?? "" })}
          >
            <SelectTrigger
              {...controlProps(`${prefix}tehsil`, errors.tehsil, true)}
              className="w-full"
            >
              <SelectValue placeholder="Choose a tehsil" />
            </SelectTrigger>
            <SelectContent>
              {tehsilItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ) : (
        <Field
          label="Tehsil or town"
          htmlFor={`${prefix}tehsil`}
          error={errors.tehsil}
          hint={
            value.districtCode === ""
              ? undefined
              : "No tehsil list for this district — type the tehsil or town."
          }
          required
        >
          <Input
            {...controlProps(`${prefix}tehsil`, errors.tehsil, true)}
            autoComplete="off"
            maxLength={120}
            disabled={value.districtCode === ""}
            value={value.tehsil}
            onChange={(event) => onChange({ tehsil: event.target.value })}
          />
        </Field>
      )}
    </div>
  );
}
