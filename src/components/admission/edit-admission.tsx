"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { correctProgramme, updateAdmissionDetails } from "@/app/(app)/admissions/[id]/edit-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, controlProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PROGRAMMES, getProgramme, type Programme } from "@/data/programmes";
import { campusOptions, deliveryOf } from "@/lib/enrolment";

const PROGRAMME_ITEMS = (PROGRAMMES as readonly Programme[])
  .filter((p) => !p.retired)
  .map((p) => ({ value: p.code, label: p.fullName }));

/** Add or change the AIOU student ID and the form date. */
export function EditDetails({
  admissionId,
  aiouStudentId,
  submittedOn,
  today,
}: {
  admissionId: string;
  aiouStudentId: string | null;
  submittedOn: string | null;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState(aiouStudentId ?? "");
  const [date, setDate] = useState(submittedOn ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    start(async () => {
      const result = await updateAdmissionDetails({
        admissionId,
        aiouStudentId: id,
        submittedOn: date,
      });
      if (result.ok) setOpen(false);
      else setError(result.error);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setId(aiouStudentId ?? "");
          setDate(submittedOn ?? "");
          setError(null);
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <Pencil aria-hidden="true" />
        {aiouStudentId ? "Edit details" : "Add AIOU student ID"}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Admission details</DialogTitle>
            <DialogDescription>
              Add the AIOU student ID when AIOU gives it. Leave a box empty to clear it.
            </DialogDescription>
          </DialogHeader>
          <Field label="AIOU student ID" htmlFor="edit-aiou-id" optional>
            <Input
              {...controlProps("edit-aiou-id", undefined, false)}
              autoComplete="off"
              maxLength={40}
              className="font-mono tabular-nums"
              value={id}
              onChange={(e) => setId(e.target.value)}
            />
          </Field>
          <Field label="Form date" htmlFor="edit-submitted" optional error={error ?? undefined}>
            <Input
              {...controlProps("edit-submitted", error ?? undefined, false)}
              type="date"
              max={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Owner only: correct a programme, campus or starting session that was entered wrongly. */
export function CorrectProgramme({
  admissionId,
  programmeCode,
  programmeName,
  campusCode,
  startSession,
  sessions,
}: {
  admissionId: string;
  programmeCode: string;
  programmeName: string;
  campusCode: string | null;
  startSession: string;
  sessions: { code: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(programmeCode);
  const [campus, setCampus] = useState(campusCode ?? "");
  const [session, setSession] = useState(startSession);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const programme = getProgramme(code);
  const faceToFace = programme !== undefined && deliveryOf(programme) === "face_to_face";
  const campuses = programme !== undefined && faceToFace ? campusOptions(programme) : [];
  const items = PROGRAMME_ITEMS.some((i) => i.value === programmeCode)
    ? PROGRAMME_ITEMS
    : [
        ...PROGRAMME_ITEMS,
        { value: programmeCode, label: getProgramme(programmeCode)?.fullName ?? programmeName },
      ];
  const sessionItems = sessions.some((s) => s.code === startSession)
    ? sessions
    : [...sessions, { code: startSession, label: startSession }];

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    start(async () => {
      const result = await correctProgramme({
        admissionId,
        programmeCode: code,
        campusCode: faceToFace ? campus : "",
        startSession: session,
      });
      if (result.ok) setOpen(false);
      else setError(result.error);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setCode(programmeCode);
          setCampus(campusCode ?? "");
          setSession(startSession);
          setError(null);
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <Pencil aria-hidden="true" />
        Correct programme
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Correct the programme</DialogTitle>
            <DialogDescription>
              Use this when the programme, campus or starting session was entered wrongly. Fees and
              payments stay as they are. If the fee should change, change it afterwards in the fees
              table.
            </DialogDescription>
          </DialogHeader>
          <Field label="Programme" htmlFor="fix-programme">
            <Select
              items={items}
              value={code}
              onValueChange={(value) => {
                if (value === null) return;
                setCode(value);
                setCampus("");
              }}
            >
              <SelectTrigger {...controlProps("fix-programme", undefined, true)} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {faceToFace ? (
            <Field label="Campus" htmlFor="fix-campus">
              <Select
                items={campuses.map((c) => ({ value: c.code, label: c.name }))}
                value={campus === "" ? null : campus}
                onValueChange={(value) => setCampus(value ?? "")}
              >
                <SelectTrigger {...controlProps("fix-campus", undefined, true)} className="w-full">
                  <SelectValue placeholder="Choose a campus" />
                </SelectTrigger>
                <SelectContent>
                  {campuses.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}
          <Field label="Starting session" htmlFor="fix-session" error={error ?? undefined}>
            <Select
              items={sessionItems.map((s) => ({ value: s.code, label: s.label }))}
              value={session}
              onValueChange={(value) => {
                if (value !== null) setSession(value);
              }}
            >
              <SelectTrigger
                {...controlProps("fix-session", error ?? undefined, true)}
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sessionItems.map((s) => (
                  <SelectItem key={s.code} value={s.code}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save correction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
