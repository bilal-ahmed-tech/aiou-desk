"use client";

import type { ReactNode } from "react";
import { Field, MONEY_INPUT, controlProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  digitsOnly,
  EDUCATION_LEVELS,
  isEducationLevel,
  type EducationErrors,
  type EducationFields,
} from "@/lib/education";

const LEVEL_ITEMS = EDUCATION_LEVELS.map((level) => ({ value: level.value, label: level.label }));

/**
 * The boxes for one degree, as on the admission form: kind of degree, subject,
 * board or university, roll number, year, marks and grade. The certificate upload
 * is passed in as `certificate`, because the enrolment form and the student page
 * hold the file differently.
 */
export function EducationFieldset({
  idPrefix,
  value,
  errors,
  onChange,
  certificate,
}: {
  /** Makes every box id unique when several degrees are on one page. */
  idPrefix: string;
  value: EducationFields;
  errors: EducationErrors;
  onChange: (patch: Partial<EducationFields>) => void;
  certificate?: ReactNode;
}) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Kind of degree" htmlFor={id("level")} required error={errors.level}>
        <Select
          items={LEVEL_ITEMS}
          value={value.level}
          onValueChange={(next) => {
            if (next !== null && isEducationLevel(next)) onChange({ level: next });
          }}
        >
          <SelectTrigger {...controlProps(id("level"), errors.level, true)} className="w-full">
            <SelectValue placeholder="Choose one" />
          </SelectTrigger>
          <SelectContent>
            {LEVEL_ITEMS.map((level) => (
              <SelectItem key={level.value} value={level.value}>
                {level.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Subject or group" htmlFor={id("degreeName")} optional error={errors.degreeName}>
        <Input
          {...controlProps(id("degreeName"), errors.degreeName)}
          autoComplete="off"
          maxLength={80}
          placeholder="For example: FSc Pre-Engineering"
          value={value.degreeName}
          onChange={(event) => onChange({ degreeName: event.target.value })}
        />
      </Field>
      <Field
        label="Board or university"
        htmlFor={id("institute")}
        required
        error={errors.institute}
        className="sm:col-span-2"
      >
        <Input
          {...controlProps(id("institute"), errors.institute, true)}
          autoComplete="off"
          maxLength={120}
          placeholder="For example: BISE Lahore"
          value={value.institute}
          onChange={(event) => onChange({ institute: event.target.value })}
        />
      </Field>
      <Field label="Roll number" htmlFor={id("rollNo")} optional error={errors.rollNo}>
        <Input
          {...controlProps(id("rollNo"), errors.rollNo)}
          autoComplete="off"
          maxLength={30}
          value={value.rollNo}
          onChange={(event) => onChange({ rollNo: event.target.value })}
        />
      </Field>
      <Field label="Year passed" htmlFor={id("passingYear")} required error={errors.passingYear}>
        <Input
          {...controlProps(id("passingYear"), errors.passingYear, true)}
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          placeholder="2019"
          className={MONEY_INPUT}
          value={value.passingYear}
          onChange={(event) => onChange({ passingYear: digitsOnly(event.target.value, 4) })}
        />
      </Field>
      <Field label="Marks obtained" htmlFor={id("obtainedMarks")} optional error={errors.obtainedMarks}>
        <Input
          {...controlProps(id("obtainedMarks"), errors.obtainedMarks)}
          inputMode="numeric"
          autoComplete="off"
          maxLength={5}
          className={MONEY_INPUT}
          value={value.obtainedMarks}
          onChange={(event) => onChange({ obtainedMarks: digitsOnly(event.target.value, 5) })}
        />
      </Field>
      <Field label="Total marks" htmlFor={id("totalMarks")} optional error={errors.totalMarks}>
        <Input
          {...controlProps(id("totalMarks"), errors.totalMarks)}
          inputMode="numeric"
          autoComplete="off"
          maxLength={5}
          className={MONEY_INPUT}
          value={value.totalMarks}
          onChange={(event) => onChange({ totalMarks: digitsOnly(event.target.value, 5) })}
        />
      </Field>
      <Field label="Grade or division" htmlFor={id("grade")} optional error={errors.grade}>
        <Input
          {...controlProps(id("grade"), errors.grade)}
          autoComplete="off"
          maxLength={20}
          placeholder="For example: A, or First division"
          value={value.grade}
          onChange={(event) => onChange({ grade: event.target.value })}
        />
      </Field>
      {certificate ? <div className="sm:col-span-2">{certificate}</div> : null}
    </div>
  );
}
