"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { deleteDraft, fetchDraft, saveDraft } from "@/app/(app)/enrolments/new/draft-actions";
import { DraftSaver, type DraftStatus, type SaveOutcome, type SaveRequest } from "@/lib/draft-saver";
import { purgeLegacyDrafts } from "@/lib/clear-drafts";
import { fromDraftData, isMeaningful, toDraftData, type DraftData } from "@/lib/drafts";
import type { FormState } from "@/lib/enrolment";

interface Payload {
  data: DraftData;
  step: number;
  studentId: string | null;
}

const NEW_ENROLMENT = "/enrolments/new";

function payloadOf(state: FormState, step: number): Payload {
  return {
    data: toDraftData(state),
    step,
    studentId: state.studentKind === "existing" ? (state.existing?.id ?? null) : null,
  };
}

async function save(request: SaveRequest<Payload>): Promise<SaveOutcome> {
  const result = await saveDraft({
    id: request.id,
    version: request.version,
    studentId: request.payload.studentId,
    step: request.payload.step,
    data: request.payload.data,
  });
  if (result.ok) return { kind: "saved", id: result.id, version: result.version, savedAt: result.savedAt };
  if (result.reason === "conflict") return { kind: "conflict" };
  if (result.reason === "gone") return { kind: "gone" };
  if (result.reason === "rejected") return { kind: "rejected", message: result.message };
  return { kind: "retry" };
}

function pointAddressAt(path: string): void {
  try {
    window.history.replaceState(window.history.state, "", path);
  } catch {
    // The address is only a convenience. A refresh still finds the draft in the list.
  }
}

/**
 * Keeps the enrolment form safe on the server while it is filled in. It saves a moment after the
 * person stops typing, again when the tab is hidden or left, and warns before the page is closed
 * with changes that are not saved yet. The saving rules live in DraftSaver, which has its own tests.
 */
export function useEnrolmentDraft({
  state,
  step,
  blank,
  initial,
  restore,
}: {
  state: FormState;
  step: number;
  /** The untouched form. A form equal to it is not worth a draft. */
  blank: FormState;
  /** The draft this page opened, if any. */
  initial: { id: string; version: number } | null;
  /** Puts a different copy of the form on screen (used by "load the newer version"). */
  restore: (state: FormState, step: number) => void;
}) {
  const [status, setStatus] = useState<DraftStatus>({ kind: "idle" });
  const [draftId, setDraftId] = useState<string | null>(initial?.id ?? null);

  const [saver] = useState(
    () =>
      new DraftSaver<Payload>({
        save,
        onStatus: setStatus,
        onCreated: (id) => {
          setDraftId(id);
          pointAddressAt(`${NEW_ENROLMENT}?draft=${id}`);
        },
        ...(initial ? { initial: { ...initial, payload: payloadOf(state, step) } } : {}),
      }),
  );

  const latest = useRef({ state, step });
  useEffect(() => {
    latest.current = { state, step };
  });

  // An older version kept drafts, passwords included, in this browser. Remove them.
  useEffect(purgeLegacyDrafts, []);

  // Every change goes to the saver, which decides when to save.
  useEffect(() => {
    saver.update(isMeaningful(state, blank) ? payloadOf(state, step) : null);
  }, [saver, state, step, blank]);

  // Save when the tab is hidden, and when the form is left. Warn before closing with unsaved changes.
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === "hidden") void saver.flush();
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (saver.hasUnsaved()) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("beforeunload", onBeforeUnload);
      void saver.flush().finally(() => saver.release());
    };
  }, [saver]);

  /** The enrolment was saved for real: stop saving and delete the draft. */
  const finish = useCallback(async () => {
    const id = await saver.stop();
    pointAddressAt(NEW_ENROLMENT);
    setDraftId(null);
    setStatus({ kind: "idle" });
    if (id !== null) await deleteDraft(id);
  }, [saver]);

  /** The person threw the draft away. The form is reset by the caller. */
  const discard = useCallback(async () => {
    const id = await saver.stop();
    saver.reset();
    pointAddressAt(NEW_ENROLMENT);
    setDraftId(null);
    if (id !== null) await deleteDraft(id);
  }, [saver]);

  /** A new, blank form after "Enrol another". */
  const restart = useCallback(() => {
    saver.reset();
    pointAddressAt(NEW_ENROLMENT);
    setDraftId(null);
  }, [saver]);

  /** After a conflict: take the other tab's version. */
  const loadNewer = useCallback(async () => {
    const id = saver.draftId;
    if (id === null) return;
    const result = await fetchDraft(id);
    if (!result.ok) {
      // It was deleted in the meantime: keep what is on screen as a new draft.
      await saver.keepMineAsNew(payloadOf(latest.current.state, latest.current.step));
      return;
    }
    const restored = fromDraftData(result.data.data, blank);
    saver.adopt(id, result.data.version, payloadOf(restored, result.data.step));
    restore(restored, result.data.step);
  }, [saver, blank, restore]);

  /** After a conflict: keep the form on screen as its own new draft and leave the other copy alone. */
  const keepMine = useCallback(async () => {
    await saver.keepMineAsNew(payloadOf(latest.current.state, latest.current.step));
  }, [saver]);

  return { status, draftId, finish, discard, restart, loadNewer, keepMine };
}
