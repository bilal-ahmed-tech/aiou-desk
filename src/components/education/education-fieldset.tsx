"use client";

import { useState, type ReactNode } from "react";
import { Field, MONEY_INPUT, controlProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  digitsOnly,
  EDUCATION_BOARDS,
  EDUCATION_GRADES,
  EDUCATION_LEVELS,
  educationYears,
  isEducationLevel,
  type EducationErrors,
  type EducationFields,
} from "@/lib/education";

const OTHER = "__other";
const BOARD_ITEMS = [
  ...EDUCATION_BOARDS.map((board) => ({ value: board as string, label: board as string })),
  { value: OTHER, label: "Another board or university" },
];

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
  const isListedBoard = (EDUCATION_BOARDS as readonly string[]).includes(value.institute);
  // Typing a different board stays open even while the box is empty.
  const [otherBoard, setOtherBoard] = useState(value.institute !== "" && !isListedBoard);
  const boardChoice = otherBoard ? OTHER : isListedBoard ? value.institute : null;

  const yearValues = educationYears(new Date().getFullYear());
  if (value.passingYear !== "" && !yearValues.includes(value.passingYear)) yearValues.unshift(value.passingYear);
  const yearItems = yearValues.map((year) => ({ value: year, label: year }));
  const gradeValues: string[] = [...EDUCATION_GRADES];
  if (value.grade !== "" && !gradeValues.includes(value.grade)) gradeValues.push(value.grade);
  const gradeItems = gradeValues.map((grade) => ({ value: grade, label: grade }));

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
        htmlFor={id(otherBoard ? "board" : "institute")}
        required
        error={errors.institute}
        className="sm:col-span-2"
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <Select
            items={BOARD_ITEMS}
            value={boardChoice}
            onValueChange={(next) => {
              if (next === null) return;
              if (next === OTHER) {
                setOtherBoard(true);
                onChange({ institute: "" });
              } else {
                setOtherBoard(false);
                onChange({ institute: next });
              }
            }}
          >
            <SelectTrigger
              {...controlProps(id(otherBoard ? "board" : "institute"), otherBoard ? undefined : errors.institute, true)}
              className="w-full"
            >
              <SelectValue placeholder="Choose a board" />
            </SelectTrigger>
            <SelectContent>
              {BOARD_ITEMS.map((board) => (
                <SelectItem key={board.value} value={board.value}>
                  {board.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {otherBoard ? (
            <Input
              {...controlProps(id("institute"), errors.institute, true)}
              aria-label="Name of the board or university"
              autoComplete="off"
              maxLength={120}
              placeholder="For example: University of the Punjab"
              value={value.institute}
              onChange={(event) => onChange({ institute: event.target.value })}
            />
          ) : null}
        </div>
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
        <Select
          items={yearItems}
          value={value.passingYear === "" ? null : value.passingYear}
          onValueChange={(next) => {
            if (next !== null) onChange({ passingYear: next });
          }}
        >
          <SelectTrigger {...controlProps(id("passingYear"), errors.passingYear, true)} className="w-full">
            <SelectValue placeholder="Choose the year" />
          </SelectTrigger>
          <SelectContent>
            {yearItems.map((year) => (
              <SelectItem key={year.value} value={year.value}>
                {year.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
        <Select
          items={gradeItems}
          value={value.grade === "" ? null : value.grade}
          onValueChange={(next) => {
            if (next !== null) onChange({ grade: next });
          }}
        >
          <SelectTrigger {...controlProps(id("grade"), errors.grade)} className="w-full">
            <SelectValue placeholder="Choose one" />
          </SelectTrigger>
          <SelectContent>
            {gradeItems.map((grade) => (
              <SelectItem key={grade.value} value={grade.value}>
                {grade.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {certificate ? <div className="sm:col-span-2">{certificate}</div> : null}
    </div>
  );
}
