import { describe, expect, it } from "vitest";
import {
  SECRET_KEYS,
  draftBytes,
  draftTitle,
  fromDraftData,
  isMeaningful,
  toDraftData,
} from "@/lib/drafts";
import { initialState, type FormState } from "@/lib/enrolment";
import { emptyEducation } from "@/lib/education";

const blank = () => initialState("2026-2", "2026-12-15");
const UUID = "123e4567-e89b-42d3-a456-426614174000";

function filled(): FormState {
  return {
    ...blank(),
    fullName: "Ayesha Khan",
    cnic: "3520212345671",
    phone: "03001234567",
    programmeCode: "BA",
    studentFees: ["8000", "8000"],
    lmsUsername: "ayesha",
    lmsPassword: "secret-lms",
    cmsPassword: "secret-cms",
    firstPaymentProof: new File(["x"], "proof.png"),
    studentPhoto: new File(["x"], "me.png"),
    education: [
      { ...emptyEducation("d1"), level: "matric", institute: "Govt High School", certificate: new File(["x"], "cert.pdf") },
    ],
  };
}

describe("what a draft keeps", () => {
  it("never includes a password, photo or file", () => {
    const data = toDraftData(filled());
    for (const key of SECRET_KEYS) expect(data).not.toHaveProperty(key);
    const text = JSON.stringify(data);
    expect(text).not.toContain("secret-lms");
    expect(text).not.toContain("secret-cms");
    expect(text).not.toContain("certificate");
  });

  it("survives being sent as JSON and read back", () => {
    const data = JSON.parse(JSON.stringify(toDraftData(filled()))) as unknown;
    const back = fromDraftData(data, blank());
    expect(back.fullName).toBe("Ayesha Khan");
    expect(back.studentFees).toEqual(["8000", "8000"]);
    expect(back.education[0]).toMatchObject({ level: "matric", institute: "Govt High School", certificate: null });
    expect(back.lmsUsername).toBe("ayesha");
  });
});

describe("reading a saved draft that cannot be trusted", () => {
  it("never restores secrets or files, even when the data holds them", () => {
    const back = fromDraftData(
      { fullName: "A", lmsPassword: "x", cmsPassword: "y", studentPhoto: "p", firstPaymentProof: "q" },
      blank(),
    );
    expect(back.lmsPassword).toBe("");
    expect(back.cmsPassword).toBe("");
    expect(back.studentPhoto).toBeNull();
    expect(back.firstPaymentProof).toBeNull();
  });

  it("returns the blank form for anything that is not an object", () => {
    for (const bad of [null, undefined, "text", 42, [1, 2], true]) {
      expect(fromDraftData(bad, blank())).toEqual(blank());
    }
  });

  it("falls back field by field when a value has the wrong type or is not an allowed choice", () => {
    const back = fromDraftData(
      { fullName: 123, cnic: { a: 1 }, status: "cancelled", whatsappMode: "carrier-pigeon", studentKind: "other", discountType: "huge", studentFees: "8000", statusTouched: "yes" },
      blank(),
    );
    expect(back.fullName).toBe("");
    expect(back.cnic).toBe("");
    expect(back.status).toBe("in_process");
    expect(back.whatsappMode).toBe(blank().whatsappMode);
    expect(back.studentKind).toBe("new");
    expect(back.discountType).toBe("");
    expect(back.studentFees).toEqual([]);
    expect(back.statusTouched).toBe(false);
  });

  it("keeps the good fields next to a bad one", () => {
    const back = fromDraftData({ fullName: "Good", cnic: 5 }, blank());
    expect(back.fullName).toBe("Good");
    expect(back.cnic).toBe("");
  });

  it("drops unknown keys and cannot be poisoned through the prototype", () => {
    const data = JSON.parse('{"fullName":"A","__proto__":{"polluted":true},"constructor":{"x":1},"extra":"no"}') as unknown;
    const back = fromDraftData(data, blank()) as unknown as Record<string, unknown>;
    expect(back).not.toHaveProperty("extra");
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.keys(back)).not.toContain("constructor");
  });

  it("refuses over-long text instead of storing it", () => {
    const back = fromDraftData({ fullName: "x".repeat(500), address: "y".repeat(5000) }, blank());
    expect(back.fullName).toBe("");
    expect(back.address).toBe("");
  });

  it("limits the degrees to 8 and cleans each one", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ key: `k${i}`, level: "matric", institute: "School" }));
    const back = fromDraftData({ education: [...many, "junk", null, 7] }, blank());
    expect(back.education).toHaveLength(8);
    const odd = fromDraftData({ education: [{ level: "wizard", institute: "S", passingYear: 2020 }] }, blank());
    expect(odd.education[0]?.level).toBe("");
    expect(odd.education[0]?.passingYear).toBe("");
    expect(odd.education[0]?.key).toBe("degree-1");
  });

  it("only accepts a saved student with a real id", () => {
    const good = { id: UUID, fullName: "A", fatherName: "B", phone: "0300" };
    expect(fromDraftData({ studentKind: "existing", existing: good }, blank()).existing).toEqual(good);
    expect(fromDraftData({ studentKind: "existing", existing: { ...good, id: "not-a-uuid" } }, blank()).existing).toBeNull();
    expect(fromDraftData({ existing: "someone" }, blank()).existing).toBeNull();
  });

  it("limits the fee lists", () => {
    expect(fromDraftData({ studentFees: Array.from({ length: 50 }, () => "1") }, blank()).studentFees).toEqual([]);
  });
});

describe("knowing when a form is worth a draft", () => {
  it("is not for the untouched form", () => {
    expect(isMeaningful(blank(), blank())).toBe(false);
  });
  it("is for any typed field", () => {
    expect(isMeaningful({ ...blank(), fullName: "A" }, blank())).toBe(true);
    expect(isMeaningful({ ...blank(), studentFees: ["1"] }, blank())).toBe(true);
  });
  it("ignores a password or photo alone, because they are never saved", () => {
    expect(isMeaningful({ ...blank(), lmsPassword: "x", studentPhoto: new File(["x"], "a.png") }, blank())).toBe(false);
  });
});

describe("the title and size", () => {
  it("uses the name, the saved student's name, or a plain label", () => {
    expect(draftTitle({ fullName: "  Ayesha   Khan " })).toBe("Ayesha Khan");
    expect(draftTitle({ fullName: "", existing: { fullName: "Bilal" } })).toBe("Bilal");
    expect(draftTitle({})).toBe("Untitled enrolment");
    expect(draftTitle(null)).toBe("Untitled enrolment");
    expect(draftTitle({ fullName: 5 })).toBe("Untitled enrolment");
    expect(draftTitle({ fullName: "n".repeat(400) })).toHaveLength(120);
  });

  it("adds the programme so two drafts for one student can be told apart", () => {
    const code = "matric-general";
    expect(draftTitle({ fullName: "Ayesha", programmeCode: code })).toMatch(/^Ayesha · .+/);
    expect(draftTitle({ fullName: "Ayesha", programmeCode: "no-such-code" })).toBe("Ayesha");
  });

  it("measures bytes, not characters", () => {
    expect(draftBytes({ a: "é" })).toBe(new TextEncoder().encode('{"a":"é"}').length);
  });

  it("keeps a realistic full form far below the limit", () => {
    expect(draftBytes(toDraftData(filled()))).toBeLessThan(4000);
  });
});
