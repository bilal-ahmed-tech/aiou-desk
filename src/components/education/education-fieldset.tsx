"use client";

import { useState, type ReactNode } from "react";
import { Field, MONEY_INPUT, controlProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  digitsOnly,
  EDUCATION_SUBJECTS,
  institutesFor,
  EDUCATION_GRADES,
  EDUCATION_LEVELS,
  educationYears,
  isEducationLevel,
  type EducationErrors,
  type EducationFields,
} from "@/lib/education";

const OTHER = "__other";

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
  const subjects: readonly string[] = value.level === "" ? [] : EDUCATION_SUBJECTS[value.level];
  const isListedSubject = subjects.includes(value.degreeName);
  // A subject that is not in the list stays typed in, even while the box is empty.
  const [otherSubject, setOtherSubject] = useState(value.degreeName !== "" && !isListedSubject);
  const subjectChoice = subjects.length === 0 || otherSubject ? OTHER : isListedSubject ? value.degreeName : null;
  const subjectItems = [...subjects.map((name) => ({ value: name, label: name })), { value: OTHER, label: "Other" }];
  const places = institutesFor(value.level);
  const BOARD_ITEMS = [
    ...places.list.map((board) => ({ value: board, label: board })),
    { value: OTHER, label: places.other },
  ];
  const isListedBoard = places.list.includes(value.institute);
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
            if (next === null || !isEducationLevel(next) || next === value.level) return;
            // The lists differ per kind of degree, so a choice made for another kind is cleared.
            const keepSubject = EDUCATION_SUBJECTS[next].includes(value.degreeName);
            const keepPlace = institutesFor(next).list.includes(value.institute);
            if (!keepSubject) setOtherSubject(false);
            if (!keepPlace) setOtherBoard(false);
            onChange({
              level: next,
              degreeName: keepSubject || otherSubject ? value.degreeName : "",
              institute: keepPlace || otherBoard ? value.institute : "",
            });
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
      <Field label="Subject or group" htmlFor={id(subjects.length === 0 || otherSubject ? "degreeName" : "subject")} optional error={errors.degreeName}>
        <div className="grid gap-2">
          {subjects.length > 0 ? (
            <Select
              items={subjectItems}
              value={subjectChoice}
              onValueChange={(next) => {
                if (next === null) return;
                if (next === OTHER) {
                  setOtherSubject(true);
                  onChange({ degreeName: "" });
                } else {
                  setOtherSubject(false);
                  onChange({ degreeName: next });
                }
              }}
            >
              <SelectTrigger {...controlProps(id("subject"), otherSubject ? undefined : errors.degreeName)} className="w-full">
                <SelectValue placeholder="Choose one" />
              </SelectTrigger>
              <SelectContent>
                {subjectItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          {subjects.length === 0 || otherSubject ? (
            <Input
              {...controlProps(id("degreeName"), errors.degreeName)}
              aria-label="Name of the subject or group"
              autoComplete="off"
              maxLength={80}
              placeholder="For example: FSc Pre-Engineering"
              value={value.degreeName}
              onChange={(event) => onChange({ degreeName: event.target.value })}
            />
          ) : null}
        </div>
      </Field>
      <Field
        label={places.label}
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
              <SelectValue placeholder={places.placeholder} />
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
              aria-label={`Name of the ${places.label.toLowerCase()}`}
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
