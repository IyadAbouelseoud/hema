import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { verifyChain } from "@/lib/crypto/chain";

// Owner: M5-console (agreed with M6: vitest only runs tests/**). Due-process guards live in the store, so they are tested here.
// Vitest runs in Node, which has no browser localStorage. Install a minimal in-memory Storage
// before dynamically importing the persisted Zustand store (it captures storage at module init).
let DEMO_ADMINS!: typeof import("@/lib/platform-store").DEMO_ADMINS;
let seedPlatform!: typeof import("@/lib/platform-store").seedPlatform;
let usePlatformStore!: typeof import("@/lib/platform-store").usePlatformStore;

beforeAll(async () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => { values.clear(); },
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() { return values.size; },
  } as Storage;
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  ({ DEMO_ADMINS, seedPlatform, usePlatformStore } = await import("@/lib/platform-store"));
});

const S = () => usePlatformStore.getState();
const flush = async () => { await S().flushAudit(); await S().flushAudit(); };

beforeEach(async () => {
  S().resetPlatformDemo();
  await flush();
  usePlatformStore.setState({ role: "admin", actor: DEMO_ADMINS[0] });
});

describe("platform store: seed", () => {
  it("seeds 6 offices, 3 complaints with rules triage, and keeps SLA ages relative to now", () => {
    const now = new Date("2026-12-07T06:00:00Z");
    const d = seedPlatform(now);
    expect(d.offices).toHaveLength(6);
    const sara = d.complaints.find((k) => k.id === "k-sara")!;
    expect(sara.triage?.recommendation).toBe("forward");
    expect(d.complaints.find((k) => k.id === "k-weak")!.triage?.recommendation).toBe("ask_for_info");
    // k-sara was 4 days old at the fixture anchor → still 4 days old on demo day; SLA 5 days → due in 1 day.
    expect((new Date(sara.slaDueAt!).getTime() - now.getTime()) / 86_400_000).toBeCloseTo(1, 5);
  });
  it("writes a genesis entry after reset", async () => {
    expect(S().audit[0]?.action).toBe("platform.seeded");
  });
});

describe("complaints: the AI never rejects; rejection needs two different admins", () => {
  it("a single admin cannot propose and confirm a rejection", async () => {
    expect(S().reviewComplaint("k-weak", "propose_reject", "لا توجد وقائع داعمة بعد طلب المعلومات").ok).toBe(true);
    const r = S().reviewComplaint("k-weak", "confirm_reject", "أؤكد");
    expect(r.ok).toBe(false);
    expect(S().complaints.find((k) => k.id === "k-weak")!.status).toBe("second_review");
    S().setActor(DEMO_ADMINS[1]);
    expect(S().reviewComplaint("k-weak", "confirm_reject", "راجعت الملف وأؤكد الرفض").ok).toBe(true);
    expect(S().complaints.find((k) => k.id === "k-weak")!.status).toBe("closed");
  });
  it("confirm_reject without a proposal is refused, and every non-forward action needs a note", () => {
    expect(S().reviewComplaint("k-weak", "confirm_reject", "أؤكد الرفض").ok).toBe(false);
    expect(S().reviewComplaint("k-weak", "request_info", "").ok).toBe(false);
    expect(S().reviewComplaint("k-weak", "request_info", "نحتاج واقعة واحدة على الأقل").ok).toBe(true);
    expect(S().complaints.find((k) => k.id === "k-weak")!.status).toBe("needs_info");
  });
  it("a single admin cannot close an undecided complaint (no back-door rejection)", () => {
    expect(S().reviewComplaint("k-weak", "close", "إغلاق").ok).toBe(false);
    expect(S().complaints.find((k) => k.id === "k-weak")!.status).toBe("screened");
  });
  it("confirm_reject checks the second admin before the note", () => {
    S().reviewComplaint("k-weak", "propose_reject", "لا توجد وقائع داعمة");
    const r = S().reviewComplaint("k-weak", "confirm_reject", "");
    expect(r.ok ? "" : r.errorAr).toMatch(/مراجِعًا ثانيًا/);
  });
  it("only an admin reviews", () => {
    S().setRole("supervisor");
    expect(S().reviewComplaint("k-sara", "forward", "").ok).toBe(false);
  });
});

describe("offices: due process", () => {
  it("a decision other than keep needs a notice and the office reply", () => {
    expect(S().decide({ officeId: "off-ufuq", outcome: "improvement_plan", rationaleAr: "إقرارات الأجر تظهر تأخرًا ونقصًا متكررًا", referralRouteIds: [] }).ok).toBe(false);
    const n = S().issueNotice({ officeId: "off-ufuq", zone: "yellow", score: 51, reasonsAr: ["x"], proposedOutcome: "improvement_plan" });
    expect(S().decide({ officeId: "off-ufuq", outcome: "improvement_plan", rationaleAr: "إقرارات الأجر تظهر تأخرًا ونقصًا متكررًا", referralRouteIds: [] }).ok).toBe(false);
    S().recordOfficeReply(n.ok ? n.id! : "", "نعمل على انتظام الصرف");
    expect(S().decide({ officeId: "off-ufuq", outcome: "improvement_plan", rationaleAr: "إقرارات الأجر تظهر تأخرًا ونقصًا متكررًا", referralRouteIds: [] }).ok).toBe(true);
    expect(S().offices.find((o) => o.id === "off-ufuq")!.status).toBe("improvement_plan");
    expect(S().decisions[0].officeReplyAr).toBe("نعمل على انتظام الصرف");
  });
  it("remove_and_refer needs a serious inspection or a substantiated complaint", () => {
    const n = S().issueNotice({ officeId: "off-ufuq", zone: "yellow", score: 51, reasonsAr: [], proposedOutcome: "remove_and_refer" });
    S().recordOfficeReply(n.ok ? n.id! : "", "نعترض");
    const decision = { officeId: "off-ufuq", outcome: "remove_and_refer" as const, rationaleAr: "نتيجة الزيارة الميدانية ووقائع الأجر الموثقة", referralRouteIds: ["LABOR_CLAIM" as const] };
    expect(S().decide(decision).ok).toBe(false);
    const a = S().assignInspection({ officeId: "off-ufuq", complaintIds: ["k-sara"], inspectorAlias: "المفتش", scheduledFor: "2026-12-06" });
    const id = a.ok ? a.id! : "";
    const checklist = S().inspections[0].checklist.map((c) => ({ ...c, ok: false }));
    expect(S().saveInspection(id, { checklist: checklist.map((c, i) => (i ? c : { ...c, ok: null })), attachments: [], outcome: "serious", reportAr: "x" }).ok).toBe(false);
    expect(S().saveInspection(id, { checklist, attachments: [{ id: "a", name: "p.jpg", mime: "image/jpeg", sha256: "ab", dataUrl: "data:x" }], outcome: "serious", recommendation: "remove_and_refer", reportAr: "لا توجد خطة معلنة" }).ok).toBe(true);
    expect(S().inspections[0].attachments[0].dataUrl).toBeUndefined();
    expect(S().offices.find((o) => o.id === "off-ufuq")!.status).toBe("active"); // an inspection never changes status
    const r = S().decide(decision);
    expect(r.ok).toBe(true);
    expect(S().offices.find((o) => o.id === "off-ufuq")!.status).toBe("removed");
    const dec = S().decisions[0];
    expect(new Date(dec.appealDeadline!).getTime() - new Date(dec.decidedAt).getTime()).toBe(21 * 86_400_000);
  });
  it("relocation is the trainee's choice and only after a human decision", () => {
    expect(S().chooseRelocation({ caseId: "sara-demo", fromOfficeId: "off-ufuq", toOfficeId: "off-mizan" }).ok).toBe(false);
    usePlatformStore.setState({ offices: S().offices.map((o) => (o.id === "off-ufuq" ? { ...o, status: "removed" } : o)) });
    expect(S().chooseRelocation({ caseId: "sara-demo", fromOfficeId: "off-ufuq", toOfficeId: "off-nukhba" }).ok).toBe(false); // full
    expect(S().chooseRelocation({ caseId: "sara-demo", fromOfficeId: "off-ufuq", toOfficeId: "off-mizan" }).ok).toBe(true);
    expect(S().offices.find((o) => o.id === "off-mizan")!.currentTrainees).toBe(2);
  });
});

describe("audit chain", () => {
  it("stays intact (content included) after a burst of actions, and breaks on an edit", async () => {
    S().reviewComplaint("k-sara", "forward", "");
    S().reviewComplaint("k-weak", "request_info", "نحتاج واقعة واحدة على الأقل");
    S().openIdentity("k-sara", "التواصل مع المتدربة لطلب مستند");
    S().replyTicket("t-2", "اسمك محجوب عن المكتب افتراضيًا.");
    S().setTicketStatus("t-2", "resolved");
    await flush();
    const { audit, auditPayloads } = S();
    expect(audit.map((e) => e.seq)).toEqual(audit.map((_, i) => i));
    expect(audit.length).toBe(6);
    expect(await verifyChain(audit, auditPayloads)).toEqual({ ok: true, brokenAt: null });
    const tampered = audit.map((e, i) => (i === 2 ? { ...e, actor: "شخص آخر" } : e));
    expect((await verifyChain(tampered)).brokenAt).toBe(2);
  });
});
