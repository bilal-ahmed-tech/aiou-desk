import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
let role: "owner" | "assistant" = "owner";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireActiveUser: async () => ({ id: "u1", role }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));

import { correctProgramme, updateAdmissionDetails } from "@/app/(app)/admissions/[id]/edit-actions";

const ID = "7b0f6a52-3c1e-4a7e-9d54-0d6a8b1f2c33";

beforeEach(() => {
  rpc.mockReset();
  rpc.mockResolvedValue({ data: {}, error: null });
  role = "owner";
});

describe("updateAdmissionDetails", () => {
  it("sends the ID and a null date when the date is blank", async () => {
    const r = await updateAdmissionDetails({
      admissionId: ID,
      aiouStudentId: " AB-1 ",
      submittedOn: "",
    });
    expect(r.ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith("update_admission_details", {
      p_admission_id: ID,
      p_aiou_student_id: "AB-1",
      p_submitted_on: null,
    });
  });
  it("refuses an over long ID and a bad date without calling the database", async () => {
    expect(
      (
        await updateAdmissionDetails({
          admissionId: ID,
          aiouStudentId: "x".repeat(41),
          submittedOn: "",
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await updateAdmissionDetails({
          admissionId: ID,
          aiouStudentId: "",
          submittedOn: "26/12/2026",
        })
      ).ok,
    ).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("correctProgramme", () => {
  it("is for the owner only", async () => {
    role = "assistant";
    const r = await correctProgramme({
      admissionId: ID,
      programmeCode: "matric-general",
      campusCode: "",
      startSession: "2026-autumn",
    });
    expect(r.ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("derives the name and mode from the programme list, not from the browser", async () => {
    const r = await correctProgramme({
      admissionId: ID,
      programmeCode: "matric-general",
      campusCode: "lahore",
      startSession: "2026-autumn",
    });
    expect(r.ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith(
      "correct_admission_programme",
      expect.objectContaining({
        p_programme_name: "Matric (General)",
        p_delivery_mode: "odl",
        p_campus_code: null,
      }),
    );
  });
  it("refuses an unknown programme, a bad session, and Face to Face without a valid campus", async () => {
    expect(
      (
        await correctProgramme({
          admissionId: ID,
          programmeCode: "nope",
          campusCode: "",
          startSession: "2026-autumn",
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await correctProgramme({
          admissionId: ID,
          programmeCode: "matric-general",
          campusCode: "",
          startSession: "soon",
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await correctProgramme({
          admissionId: ID,
          programmeCode: "f2f-bs-bsc-chemistry",
          campusCode: "",
          startSession: "2026-autumn",
        })
      ).ok,
    ).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});
