import type { CaseFile, Complaint, FactEvent, Office, SupportTicket } from "@/lib/types";
import { SARA } from "./sara";

// FICTIONAL regulator-side demo data (blueprint-v2 §5–§9). «نموذج افتراضي». Never replace with real offices or people.
// Story: off-ufuq (Sara's office) → yellow → field inspection → red recommended → human decision → Sara picks a green office.
// Fahd at off-sana is the other side of the coin: logged weeks below the training minimum, reports returned by the supervisor.

export const OFFICES: Office[] = [
  { id: "off-ufuq",   nameAr: "مكتب الأفق للمحاماة (افتراضي)",   city: "جدة",    practiceAreas: ["عمالي", "تجاري"],        licenceRef: "LIC-0000-01", capacity: 4, currentTrainees: 2, status: "active" },
  { id: "off-sana",   nameAr: "مكتب السنا للمحاماة (افتراضي)",   city: "جدة",    practiceAreas: ["تجاري", "عقود"],         licenceRef: "LIC-0000-02", capacity: 5, currentTrainees: 3, status: "active" },
  { id: "off-mizan",  nameAr: "مكتب الميزان للمحاماة (افتراضي)", city: "جدة",    practiceAreas: ["عمالي", "قضايا عامة"],  licenceRef: "LIC-0000-03", capacity: 3, currentTrainees: 1, status: "active" },
  { id: "off-rawasi", nameAr: "مكتب الرواسي للمحاماة (افتراضي)", city: "الرياض", practiceAreas: ["عمالي", "إداري"],       licenceRef: "LIC-0000-04", capacity: 4, currentTrainees: 2, status: "active" },
  { id: "off-nukhba", nameAr: "مكتب النخبة للمحاماة (افتراضي)",  city: "جدة",    practiceAreas: ["تجاري"],                 licenceRef: "LIC-0000-05", capacity: 2, currentTrainees: 2, status: "active" },
  { id: "off-wafa",   nameAr: "مكتب الوفاء للمحاماة (افتراضي)",  city: "الدمام",  practiceAreas: ["أحوال شخصية"],          licenceRef: "LIC-0000-06", capacity: 3, currentTrainees: 1, status: "active" },
];

const doc = { type: "bank_statement" as const, evidence: "documented" as const, attachmentIds: [] };
const decl = (note: string) => ({ type: "payday_declaration" as const, evidence: "statement" as const, attachmentIds: [], note });
const pay = (id: string, month: string, status: "received" | "late" | "partial" | "not_received", received = 4000, daysLate?: number): FactEvent =>
  ({ id, kind: "payday_confirmation", date: `${month}-27`, month, payday: { month, status, expectedAmount: 4000, receivedAmount: received, daysLate }, source: decl("إقرار بعد إشعار الصرف (محاكاة مدد)"), confirmedByUser: true });
const dep = (id: string, month: string, amount: number): FactEvent => ({ id, kind: "salary_deposit", date: `${month}-27`, month, amount, method: "transfer", source: doc, confirmedByUser: true });
const att = (id: string, date: string, hours: number, geo: "inside" | "outside" = "inside"): FactEvent =>
  ({ id, kind: "attendance", date, attendance: { checkIn: `${date}T09:00:00+03:00`, checkOut: `${date}T${String(9 + hours).padStart(2, "0")}:00:00+03:00`, geo }, source: { type: "attendance_log", evidence: "documented", attachmentIds: [] }, confirmedByUser: true });
const rep = (id: string, date: string, summaryAr: string, planItem: string | undefined, status: "approved" | "returned" | "pending", commentAr?: string): FactEvent =>
  ({ id, kind: "daily_report", date, report: { summaryAr, inPlan: !!planItem, planItem, signoff: { status, by: status === "pending" ? undefined : "المشرف (افتراضي)", commentAr } }, source: { type: "supervisor_signoff", evidence: status === "approved" ? "documented" : "statement", attachmentIds: [] }, confirmedByUser: true });

const base = (id: string, alias: string, officeId: string, city: string, areas: string[], events: FactEvent[]): CaseFile => ({
  id, traineeAlias: alias, officeId, city, practiceAreas: areas, registeredWage: 4000, contractWage: 4000,
  contractDate: "2026-09-01", registrationDate: "2026-09-03", trainingPlan: ["صياغة المذكرات", "حضور الجلسات", "البحث القانوني", "صياغة العقود"],
  attachments: [], createdAt: "2026-12-04T00:00:00.000Z", events, track: "office", expectedPayday: 27, payAgreement: "written", fundedBy: "office",
});

// Reem — Sara's colleague at off-ufuq: partial pay in November.
export const REEM = base("reem-demo", "ريم (افتراضي)", "off-ufuq", "جدة", ["تجاري"], [
  dep("r-oct", "2026-10", 4000), pay("r-pay-10", "2026-10", "late", 4000, 9),
  dep("r-nov", "2026-11", 2000), pay("r-pay-11", "2026-11", "partial", 2000),
]);

// Fahd — off-sana (a good office): the integrity side. Short weeks, reports returned by his supervisor.
const FAHD_DAYS = ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27"];
export const FAHD = base("fahd-demo", "فهد (افتراضي)", "off-sana", "جدة", ["تجاري"], [
  dep("f-oct", "2026-10", 4000), pay("f-pay-10", "2026-10", "received"),
  dep("f-nov", "2026-11", 4000), pay("f-pay-11", "2026-11", "received"),
  ...FAHD_DAYS.map((d, i) => att(`f-att-${i}`, d, i % 2 ? 3 : 5, i === 3 ? "outside" : "inside")),
  ...FAHD_DAYS.map((d, i) => rep(`f-rep-${i}`, d, i % 2 ? "مراجعة ملف" : "بحث قانوني", i % 2 ? undefined : "البحث القانوني", i < 3 ? "returned" : "pending", i < 3 ? "التقرير لا يطابق ما أُنجز فعلًا — يرجى التفصيل" : undefined)),
]);

// Healthy trainees so green offices have real (fictional) data behind their score.
const healthy = (id: string, officeId: string, city: string, areas: string[]) => base(id, `متدرب ${id.slice(-1)} (افتراضي)`, officeId, city, areas, [
  dep(`${id}-d10`, "2026-10", 4500), pay(`${id}-p10`, "2026-10", "received", 4500),
  dep(`${id}-d11`, "2026-11", 4500), pay(`${id}-p11`, "2026-11", "received", 4500),
  ...FAHD_DAYS.map((d, i) => att(`${id}-a${i}`, d, 7)),
  ...FAHD_DAYS.map((d, i) => rep(`${id}-r${i}`, d, "عمل ضمن الخطة", ["صياغة المذكرات", "حضور الجلسات", "البحث القانوني", "صياغة العقود"][i % 4], "approved")),
]);

export const NETWORK_CASES: CaseFile[] = [
  SARA, REEM, FAHD,
  healthy("tr-a", "off-sana", "جدة", ["تجاري"]), healthy("tr-b", "off-sana", "جدة", ["عقود"]),
  healthy("tr-c", "off-mizan", "جدة", ["عمالي"]), healthy("tr-d", "off-mizan", "جدة", ["عمالي"]),
  healthy("tr-e", "off-rawasi", "الرياض", ["عمالي"]), healthy("tr-f", "off-rawasi", "الرياض", ["إداري"]),
  healthy("tr-g", "off-nukhba", "جدة", ["تجاري"]), healthy("tr-h", "off-nukhba", "جدة", ["تجاري"]),
  healthy("tr-i", "off-wafa", "الدمام", ["أحوال شخصية"]),
];

export const COMPLAINTS: Complaint[] = [
  { id: "k-sara", caseId: "sara-demo", officeId: "off-ufuq", traineeAlias: "سارة (افتراضي)", anonymousToOffice: true, category: "wage_return",
    narrativeAr: "بعد نزول الراتب في نوفمبر طلب مني مدير المكتب برسالة إعادة ثلاثة آلاف ريال وحوّلتها في اليوم التالي، وفي أكتوبر سلّمته المبلغ نفسه نقدًا بعد سحبه من الصراف. أريد حفظ حقي.",
    eventIds: ["nov-dep", "nov-req", "nov-trf", "oct-dep", "oct-req", "oct-cash"], createdAt: "2026-12-01T10:00:00+03:00", status: "screened", reviews: [] },
  { id: "k-weak", officeId: "off-sana", traineeAlias: "متدرب (افتراضي)", anonymousToOffice: true, category: "other",
    narrativeAr: "المكتب سيء جدا وما يعطونا حقنا", eventIds: [], createdAt: "2026-12-02T22:40:00+03:00", status: "screened", reviews: [] },
  { id: "k-reem", caseId: "reem-demo", officeId: "off-ufuq", traineeAlias: "ريم (افتراضي)", anonymousToOffice: true, category: "wage_unpaid_late",
    narrativeAr: "تأخر راتب أكتوبر تسعة أيام، وفي نوفمبر نزل نصف الراتب فقط ولم يوضح المكتب السبب رغم أن العقد مكتوب بأربعة آلاف.",
    eventIds: ["r-nov", "r-pay-11", "r-pay-10"], createdAt: "2026-12-02T09:15:00+03:00", status: "screened", reviews: [] },
];

export const TICKETS: SupportTicket[] = [
  { id: "t-1", fromAlias: "سارة (افتراضي)", role: "trainee", subjectAr: "كيف أضيف كشف الحساب؟", status: "resolved", priority: "low", slaDueAt: "2026-12-03T12:00:00+03:00",
    messages: [
      { by: "سارة (افتراضي)", role: "trainee", at: "2026-12-03T09:00:00+03:00", textAr: "ما عرفت أرفع كشف الحساب، وين ألقاه؟" },
      { by: "المساعد", role: "assistant", at: "2026-12-03T09:00:05+03:00", textAr: "من «سجل الوقائع» اضغط «إضافة واقعة» ثم «إرفاق مستند». سيقترح النظام المبلغ والتاريخ وتؤكدينها بنفسك.", aiDraft: true },
      { by: "موظف الدعم (افتراضي)", role: "admin", at: "2026-12-03T09:20:00+03:00", textAr: "تمت مراجعة الرد وإغلاق الطلب. نحن هنا إن احتجتِ شيئًا." },
    ] },
  { id: "t-2", fromAlias: "ريم (افتراضي)", role: "trainee", subjectAr: "أخاف المكتب يعرف إني اشتكيت", status: "escalated", priority: "high", slaDueAt: "2026-12-05T12:00:00+03:00", linkedComplaintId: "k-reem",
    messages: [
      { by: "ريم (افتراضي)", role: "trainee", at: "2026-12-04T21:00:00+03:00", textAr: "إذا رفعت الشكوى هل بيعرف المكتب اسمي؟ أخاف يوقفون تدريبي." },
      { by: "المساعد", role: "assistant", at: "2026-12-04T21:00:04+03:00", textAr: "هذا سؤال مهم، حوّلته لموظف مختص ليرد عليك شخصيًا.", aiDraft: true },
    ] },
];
