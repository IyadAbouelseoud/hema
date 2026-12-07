// Initial data. Names, offices and references are fictional. Do not add real people, firms or IDs.
import type {
  Account, Circular, OfficeHearing, SupportRequest, Contact, Inspection, Invitation, Justification, LearningModule, LicenceApplication, MatchRound, ConflictRegister, Message, Thread,
  MonthlyReport, Office, Placement, Plan, PracticeArea, Seat, SessionClaim, Supervisor, Task, Trainee, TrackModule,
} from "@/lib/domain/types";
import type { NajizSessionRecord } from "@/lib/domain/rules";
import type { Attachment } from "@/lib/domain/types";
import { addMonths, conflictCheck } from "@/lib/domain/rules";

export const ACCOUNTS: Account[] = [
  { id: "acc-trainee", role: "trainee", name: "نورة القحطاني", title: "محامية متدربة", orgName: "مكتب أركان العدل للمحاماة", refId: "t1" },
  { id: "acc-graduate", role: "trainee", name: "عبدالرحمن الحارثي", title: "خريج قانون", orgName: "يبحث عن مقعد تدريب", refId: "t4" },
  { id: "acc-licensing", role: "trainee", name: "ماجد الشهراني", title: "محامٍ متدرب", orgName: "مكتب أركان العدل للمحاماة", refId: "t10" },
  { id: "acc-office", role: "office", name: "خالد المالكي", title: "محامٍ مشرف", orgName: "مكتب أركان العدل للمحاماة", refId: "s1" },
  { id: "acc-host", role: "office", name: "بدر العتيبي", title: "محامٍ مشرف · مكتب مضيف", orgName: "مكتب ميثاق للمحاماة", refId: "s5" },
  { id: "acc-authority", role: "authority", name: "ريم السبيعي", title: "مختصة متابعة التدريب", orgName: "الإدارة العامة لشؤون المتدربين", refId: "staff-1" },
  { id: "acc-inspector", role: "inspector", name: "ياسر البقمي", title: "مفتش ميداني", orgName: "إدارة الرقابة الميدانية — جدة", refId: "insp-1" },
];

export const OFFICES: Office[] = [
  { id: "o1", name: "مكتب أركان العدل للمحاماة", city: "جدة", practiceAreas: ["commercial", "real_estate", "enforcement", "general"], licenceNo: "41/7782", badge: "accredited", lastInspection: { date: "2026-06-14", outcome: "compliant" } },
  { id: "o2", name: "شركة مِرسال للمحاماة والاستشارات", city: "جدة", practiceAreas: ["family", "criminal", "general"], licenceNo: "41/9120", hosting: { capacity: 2 } },
  { id: "o3", name: "مكتب نصّ وبيّنة للمحاماة", city: "الرياض", practiceAreas: ["commercial", "labor", "administrative"], licenceNo: "11/3305", badge: "accredited" },
  { id: "o4", name: "مكتب الركن الوثيق للمحاماة", city: "الدمام", practiceAreas: ["labor", "family", "enforcement"], licenceNo: "31/1418" },
  { id: "o5", name: "مكتب ميثاق للمحاماة", city: "جدة", practiceAreas: ["labor", "administrative", "criminal"], licenceNo: "41/6631", badge: "accredited", hosting: { capacity: 3 }, lastInspection: { date: "2026-03-02", outcome: "compliant" } },
  { id: "o6", name: "مكتب سَنَد للمحاماة", city: "جدة", practiceAreas: ["labor", "commercial", "administrative"], licenceNo: "41/8045" },
];

/** Open matters each host office declares for the conflict check (fictional parties). */
export const HOST_CASES: Record<string, { ref: string; court: string; caseType: PracticeArea; client: string; opponent: string }[]> = {
  o5: [
    { ref: "LB-7710-31022", court: "المحكمة العمالية بجدة", caseType: "labor", client: "عامر الحربي", opponent: "مؤسسة البناء الحديث" },
    { ref: "LB-7710-30871", court: "المحكمة العمالية بجدة", caseType: "labor", client: "شركة رواسي للمقاولات", opponent: "سعد الغامدي" },
    { ref: "AD-7710-11420", court: "المحكمة الإدارية بجدة", caseType: "administrative", client: "مؤسسة الأفق للتعليم", opponent: "جهة حكومية (إلغاء قرار إداري)" },
    { ref: "CR-7710-05521", court: "المحكمة الجزائية بجدة", caseType: "criminal", client: "مؤسسة الوفاق", opponent: "الحق العام" },
    { ref: "LB-7710-31190", court: "المحكمة العمالية بجدة", caseType: "labor", client: "هيفاء الزهراني", opponent: "شركة مدار للخدمات" },
  ],
  o2: [
    { ref: "FM-2290-40118", court: "محكمة الأحوال الشخصية بجدة", caseType: "family", client: "نوال العمري", opponent: "فيصل العمري" },
    { ref: "FM-2290-40306", court: "محكمة الأحوال الشخصية بجدة", caseType: "family", client: "عبدالله القرني", opponent: "مها السالم" },
    { ref: "CR-2290-07714", court: "المحكمة الجزائية بجدة", caseType: "criminal", client: "ياسر الجهني", opponent: "الحق العام" },
  ],
};
/** Clients of each home office, used only for the conflict check (fictional). */
export const OFFICE_CLIENTS: Record<string, string[]> = {
  o1: ["مؤسسة البناء الحديث", "مؤسسة الوفاق", "شركة مسار للتجارة", "مجموعة الصفوة العقارية"],
  o2: ["نوال العمري"],
};

export const SUPERVISORS: Supervisor[] = [
  { id: "s1", officeId: "o1", name: "خالد المالكي", yearsPractice: 11, traineeCap: 4 },
  { id: "s2", officeId: "o2", name: "منيرة الدوسري", yearsPractice: 6, traineeCap: 3 },
  { id: "s3", officeId: "o3", name: "سلطان العمري", yearsPractice: 14, traineeCap: 5 },
  { id: "s4", officeId: "o4", name: "هند الغامدي", yearsPractice: 8, traineeCap: 3 },
  { id: "s5", officeId: "o5", name: "بدر العتيبي", yearsPractice: 9, traineeCap: 4 },
  { id: "s6", officeId: "o6", name: "وليد الحازمي", yearsPractice: 7, traineeCap: 3 },
];

export const PLANS: Plan[] = [{
  id: "p1",
  title: "خطة التدريب العملي والنظري — المسار العام",
  basis: "مبنية على متطلبات وزارة العدل للتدريب (اللائحة التنفيذية لنظام المحاماة، المواد 28–34)",
  approvedBy: "الهيئة السعودية للمحامين", approvedAt: "2025-02-20",
  items: [
    // Both years
    { id: "i1", title: "حضور الجلسات", category: "sessions", requiredCount: 40, unit: "جلسة" },
    { id: "i2", title: "المرافعة بحسب الصلاحيات", category: "pleading", requiredCount: 10, unit: "جلسة" },
    { id: "i3", title: "إعداد اللوائح والمذكرات", category: "drafting", requiredCount: 20, unit: "لائحة" },
    { id: "i7", title: "دراسة الأنظمة واللوائح", category: "study", requiredCount: 60, unit: "ساعة" },
    { id: "i8", title: "أخلاقيات المهنة", category: "ethics", requiredCount: 10, unit: "ساعة" },
    // Year one: every case type, practically (own office or a supplementary placement)
    { id: "i4", title: "القضايا التجارية", category: "sessions", requiredCount: 6, unit: "قضية", caseType: "commercial", year: 1 },
    { id: "i5", title: "القضايا العمالية", category: "sessions", requiredCount: 6, unit: "قضية", caseType: "labor", year: 1 },
    { id: "i6", title: "قضايا الأحوال الشخصية", category: "sessions", requiredCount: 4, unit: "قضية", caseType: "family", year: 1 },
    { id: "i9", title: "القضايا الجزائية", category: "sessions", requiredCount: 4, unit: "قضية", caseType: "criminal", year: 1 },
    { id: "i10", title: "القضايا الإدارية", category: "sessions", requiredCount: 3, unit: "قضية", caseType: "administrative", year: 1 },
    // Year two: depth in the trainee's chosen specialization
    { id: "i11", title: "قضايا التخصص", category: "sessions", requiredCount: 20, unit: "قضية", year: 2, specialization: true },
    { id: "i12", title: "المرافعة في التخصص", category: "pleading", requiredCount: 8, unit: "جلسة", year: 2, specialization: true },
    { id: "i13", title: "مذكرات ولوائح في التخصص", category: "drafting", requiredCount: 10, unit: "لائحة", year: 2, specialization: true },
  ],
}];

export const MODULES: LearningModule[] = [
  { id: "m1", title: "نظام العمل: النزاعات العمالية أمام المحاكم العمالية", provider: "jtc", hours: 12, caseType: "labor", countsToward: "study" },
  { id: "m2", title: "صياغة لوائح الدعوى العمالية", provider: "sba", hours: 6, caseType: "labor", countsToward: "study" },
  { id: "m3", title: "نظام الأحوال الشخصية: التطبيقات القضائية", provider: "jtc", hours: 10, caseType: "family", countsToward: "study" },
  { id: "m4", title: "الإجراءات أمام المحاكم الإدارية", provider: "sba", hours: 8, caseType: "administrative", countsToward: "study" },
  { id: "m6", title: "الإجراءات الجزائية: من الضبط إلى الحكم", provider: "jtc", hours: 10, caseType: "criminal", countsToward: "study" },
  { id: "m5", title: "قضايا التنفيذ: من السند إلى الحجز", provider: "jtc", hours: 8, caseType: "enforcement", countsToward: "study" },
];


// ── The trainee at licensing (t10): 24 months complete, every plan item met. Generated so the totals add up exactly. ──
const COURT: Record<string, string> = {
  i1: "المحكمة العامة بجدة", i2: "المحكمة التجارية بجدة", i4: "المحكمة التجارية بجدة", i5: "المحكمة العمالية بجدة",
  i6: "محكمة الأحوال الشخصية بجدة", i9: "المحكمة الجزائية بجدة", i10: "المحكمة الإدارية بجدة", i11: "المحكمة التجارية بجدة", i12: "المحكمة التجارية بجدة",
};
const T10_PLACEMENT: Record<string, string> = { i5: "pl-t10-labor", i6: "pl-t10-family", i9: "pl-t10-criminal", i10: "pl-t10-admin" };
function spread(items: [string, number][], months: string[]) {
  const flat = items.flatMap(([id, n]) => Array.from({ length: n }, () => id));
  return months.map((m, i) => flat.filter((_, j) => j % months.length === i).map((id) => ({ m, id })));
}
const monthsFrom = (from: string, n: number) => Array.from({ length: n }, (_, i) => addMonths(from, i));
const T10_Y1 = monthsFrom("2024-11", 12);
const T10_Y2 = monthsFrom("2025-11", 12);
const LICENSING_SESSIONS: (SessionClaim & { month: string })[] = [
  ...spread([["i4", 6], ["i5", 6], ["i6", 4], ["i9", 4], ["i10", 3], ["i1", 20], ["i2", 4]], T10_Y1).flat(),
  ...spread([["i11", 20], ["i12", 8], ["i1", 20], ["i2", 6]], T10_Y2).flat(),
].map(({ m, id }, n) => ({
  id: `s10-${n}`, month: m, najizRef: `JD-${3900 + n}-${11000 + n * 13}`, date: `${m}-${String(5 + (n % 20)).padStart(2, "0")}`,
  court: COURT[id], role: (id === "i2" || id === "i12" ? "pleading" : "assisting") as SessionClaim["role"], planItemId: id,
  placementId: T10_PLACEMENT[id], check: "confirmed" as const, checkNote: "سجل مطابق في ناجز.",
}));
function licensingTasks(): Task[] {
  const titles = ["إعداد لائحة دعوى تجارية", "مذكرة جوابية", "لائحة اعتراض على حكم", "مذكرة ختامية", "صياغة طلب تنفيذ"];
  const list = [...Array.from({ length: 20 }, (_, i) => ({ id: "i3", m: [...T10_Y1, ...T10_Y2][i] , n: i })),
    ...Array.from({ length: 10 }, (_, i) => ({ id: "i13", m: T10_Y2[i + 2], n: i + 20 }))];
  return list.map(({ id, m, n }) => ({
    id: `k10-${n}`, traineeId: "t10", planItemId: id, title: `${titles[n % titles.length]}${id === "i13" ? " (تجاري)" : ""}`,
    due: `${m}-20`, dueTime: "14:00", status: "approved", month: m, submittedAt: `${m}-18T10:00:00Z`,
  }));
}

const base = (id: string, name: string, city: string, extra: Partial<Trainee>): Trainee => {
  const t: Trainee = {
    id, name, city, nationalIdMasked: `1•••••••${10 + ((Number(id.slice(1)) * 37) % 89)}`,
    degree: "بكالوريوس القانون", graduationYear: 2025, skills: [], interests: [], courses: [],
    availability: "now", registryVisible: true, stage: "graduate", theoretical: { track: "none", progressPct: 0 }, ...extra,
  };
  // Completed modules follow the recorded progress: 10 modules of 10 hours per track.
  const n = Math.round(t.theoretical.progressPct / 10);
  if (t.theoretical.track !== "none") t.theoretical = { ...t.theoretical, doneModules: Array.from({ length: n }, (_, i) => `${t.theoretical.track}-${i + 1}`) };
  return t;
};

export const TRAINEES: Trainee[] = [
  base("t1", "نورة القحطاني", "جدة", {
    degree: "بكالوريوس القانون — جامعة الملك عبدالعزيز", graduationYear: 2024, gpa: "4.21 / 5",
    skills: ["صياغة العقود", "البحث النظامي", "الإنجليزية القانونية"], interests: ["commercial", "labor"],
    headline: "متدربة في القضايا التجارية، أهتم بالعقود والتحكيم.", languages: ["العربية", "الإنجليزية"],
    experience: [
      { id: "x1", kind: "internship", title: "تدريب صيفي", org: "الإدارة القانونية بشركة ساحل للتطوير", from: "2023-06", to: "2023-08" },
      { id: "x2", kind: "moot", title: "مسابقة المحكمة الصورية", org: "جامعة الملك عبدالعزيز", from: "2023-02", to: "2023-04", note: "المركز الثاني" },
    ],
    courses: [{ title: "الاعتماد المهني السعودي للقانونيين", provider: "sba", hours: 100, done: false }],
    availability: "training", registryVisible: false, stage: "training", theoretical: { track: "sba", progressPct: 60 },
    officeId: "o1", supervisorId: "s1", planId: "p1", startDate: "2026-01-01", najizRegisteredAt: "2026-01-04",
  }),
  base("t2", "فهد الشهري", "جدة", {
    degree: "بكالوريوس الأنظمة — جامعة جدة", graduationYear: 2024, availability: "training", registryVisible: false,
    stage: "training", theoretical: { track: "jtc", progressPct: 30 }, officeId: "o2", supervisorId: "s2", planId: "p1",
    startDate: "2025-09-01", najizRegisteredAt: "2025-09-04", specialization: "family",
  }),
  base("t3", "لمى الزهراني", "جدة", {
    degree: "بكالوريوس القانون — جامعة الملك عبدالعزيز", graduationYear: 2025, availability: "training", registryVisible: false,
    stage: "training", theoretical: { track: "sba", progressPct: 20 }, officeId: "o1", supervisorId: "s1", planId: "p1",
    startDate: "2026-04-01", najizRegisteredAt: "2026-04-02",
  }),
  base("t4", "عبدالرحمن الحارثي", "جدة", {
    degree: "بكالوريوس القانون — جامعة الملك عبدالعزيز", gpa: "4.62 / 5", skills: ["التحكيم التجاري", "الإنجليزية القانونية", "صياغة المذكرات"],
    interests: ["commercial", "enforcement"], theoretical: { track: "sba", progressPct: 100 },
    headline: "خريج قانون أبحث عن مقعد في التجاري أو التنفيذ بجدة.", languages: ["العربية", "الإنجليزية"],
    experience: [
      { id: "x1", kind: "internship", title: "متدرب صيفي", org: "مركز التحكيم التجاري — فرع جدة", from: "2024-06", to: "2024-08" },
      { id: "x2", kind: "volunteer", title: "متطوع في الإرشاد القانوني", org: "عيادة كلية الحقوق", from: "2024-09", to: "2025-05", note: "42 استشارة موثّقة" },
      { id: "x3", kind: "research", title: "بحث تخرج: إنفاذ أحكام التحكيم الأجنبية", org: "جامعة الملك عبدالعزيز", from: "2025-01", to: "2025-05" },
    ],
    courses: [{ title: "الاعتماد المهني السعودي للقانونيين", provider: "sba", hours: 100, done: true }],
  }),
  base("t5", "ريما العنزي", "الرياض", {
    degree: "بكالوريوس الأنظمة — جامعة الملك سعود", gpa: "3.71 / 4", skills: ["نظام العمل", "البحث النظامي"],
    interests: ["labor", "administrative"], theoretical: { track: "jtc", progressPct: 45 }, availability: "within_month",
    courses: [{ title: "تطوير المحامين — المستوى الأول", provider: "jtc", hours: 40, done: true }],
  }),
  base("t6", "شهد المطيري", "جدة", {
    degree: "بكالوريوس القانون — جامعة جدة", graduationYear: 2024, availability: "training", registryVisible: false,
    stage: "training", theoretical: { track: "sba", progressPct: 50 }, officeId: "o2", supervisorId: "s2", planId: "p1",
    startDate: "2025-06-01", najizRegisteredAt: "2025-06-03", specialization: "criminal",
  }),
  base("t7", "تركي السهلي", "جدة", {
    degree: "بكالوريوس الشريعة — جامعة أم القرى", gpa: "4.05 / 5", skills: ["الأحوال الشخصية", "الفقه وأصوله", "الترافع"],
    interests: ["family", "criminal"], theoretical: { track: "jtc", progressPct: 70 },
  }),
  base("t8", "جود الشمري", "الدمام", {
    degree: "بكالوريوس القانون — جامعة الإمام عبدالرحمن بن فيصل", gpa: "3.4 / 4", skills: ["العقود", "نظام الشركات"],
    interests: ["commercial", "labor"], availability: "within_month",
  }),
  base("t10", "ماجد الشهراني", "جدة", {
    degree: "بكالوريوس القانون — جامعة الملك عبدالعزيز", graduationYear: 2024, gpa: "4.35 / 5",
    skills: ["التقاضي التجاري", "صياغة اللوائح", "التنفيذ"], interests: ["commercial"], languages: ["العربية", "الإنجليزية"],
    courses: [{ title: "الاعتماد المهني السعودي للقانونيين", provider: "sba", hours: 100, done: true }],
    availability: "training", registryVisible: false, stage: "licensing", theoretical: { track: "sba", progressPct: 100 },
    officeId: "o1", supervisorId: "s1", planId: "p1", startDate: "2024-11-01", najizRegisteredAt: "2024-11-03", specialization: "commercial",
  }),
  base("t9", "مشاعل الرشيدي", "جدة", {
    degree: "بكالوريوس القانون — جامعة الملك عبدالعزيز", gpa: "4.40 / 5", skills: ["الأنظمة العقارية", "التنفيذ", "صياغة العقود"],
    interests: ["real_estate", "enforcement", "commercial"], theoretical: { track: "sba", progressPct: 80 },
  }),
];

export const SEATS: Seat[] = [
  { id: "seat1", officeId: "o1", supervisorId: "s1", city: "جدة", practiceAreas: ["commercial", "real_estate"], hoursPerWeek: 40, stipend: 4500, planId: "p1", openings: 1, publishedAt: "2026-11-20", closesAt: "2026-12-31", requirements: ["بكالوريوس قانون أو شريعة", "التفرغ الكامل"], title: "متدرب في التقاضي التجاري والعقاري", description: "تحضر جلسات الدوائر التجارية وتعدّ اللوائح مع فريق التقاضي.", preferredSkills: ["صياغة المذكرات", "التحكيم التجاري"], state: "published" },
  { id: "seat2", officeId: "o3", supervisorId: "s3", city: "الرياض", practiceAreas: ["labor", "administrative"], hoursPerWeek: 40, stipend: 5000, planId: "p1", openings: 2, publishedAt: "2026-11-25", closesAt: "2026-12-31", requirements: ["بكالوريوس قانون أو أنظمة"], title: "متدرب في القضايا العمالية والإدارية", preferredSkills: ["نظام العمل"], state: "published" },
  { id: "seat3", officeId: "o2", supervisorId: "s2", city: "جدة", practiceAreas: ["family", "criminal"], hoursPerWeek: 35, stipend: 3000, planId: "p1", openings: 1, publishedAt: "2026-11-28", closesAt: "2026-12-31", requirements: ["بكالوريوس شريعة أو قانون"] },
  { id: "seat4", officeId: "o4", supervisorId: "s4", city: "الدمام", practiceAreas: ["labor", "enforcement"], hoursPerWeek: 40, stipend: 4000, planId: "p1", openings: 1, publishedAt: "2026-12-01", closesAt: "2026-12-31", requirements: ["بكالوريوس قانون"] },
];

// Months the main trainee has already reported and had approved (Jan 2026 → Oct 2026).
const approvedMonths = (from: string, to: string) => { const out: string[] = []; for (let m = from; m <= to; m = addMonths(m, 1)) out.push(m); return out; };

export const REPORTS: MonthlyReport[] = [
  ...[...T10_Y1, ...T10_Y2].map((month, i): MonthlyReport => ({
    id: `r-t10-${month}`, traineeId: "t10", month,
    taskIds: licensingTasks().filter((k) => k.month === month).map((k) => k.id),
    sessions: LICENSING_SESSIONS.filter((x) => x.month === month).map(({ month: _m, ...x }) => x), // eslint-disable-line @typescript-eslint/no-unused-vars
    study: [
      ...(i < 10 ? [{ moduleId: "m5", planItemId: "i7", hours: 6, note: "" }] : []),
      ...(i === 2 ? [{ moduleId: "ethics", planItemId: "i8", hours: 10, note: "" }] : []),
    ],
    gaps: [], summary: "", status: "approved", submittedAt: `${addMonths(month, 1)}-05`, reviewedAt: `${addMonths(month, 1)}-07`,
  })),
  ...approvedMonths("2026-01", "2026-10").map((month, i): MonthlyReport => ({
    id: `r-t1-${month}`, traineeId: "t1", month, taskIds: [], study: i % 3 === 0 ? [{ moduleId: "m5", planItemId: "i7", hours: 3, note: "" }] : [],
    sessions: [
      { id: `ss-${month}`, najizRef: `JD-${4470 + i}-${1000 + i * 7}`, date: `${month}-12`, court: "المحكمة التجارية بجدة", role: "assisting", planItemId: i % 2 ? "i1" : "i4", check: "confirmed", checkNote: "سجل مطابق في ناجز." },
      // June–August 2026: supplementary placement for family cases at another Jeddah office
      ...(month >= "2026-06" && month <= "2026-08" ? [{ id: `sf-${month}`, najizRef: `JD-${5810 + i}-${2200 + i}`, date: `${month}-20`, court: "محكمة الأحوال الشخصية بجدة", role: "assisting" as const, planItemId: "i6", placementId: "pl1", check: "confirmed" as const, checkNote: "سجل مطابق في ناجز." }] : []),
    ],
    gaps: [], summary: "", status: "approved", submittedAt: `${addMonths(month, 1)}-04`, reviewedAt: `${addMonths(month, 1)}-06`,
  })),
  ...approvedMonths("2026-04", "2026-09").map((month): MonthlyReport => ({
    id: `r-t3-${month}`, traineeId: "t3", month, taskIds: [], study: [], sessions: [], gaps: [], summary: "", status: "approved", submittedAt: `${addMonths(month, 1)}-08`,
  })),
  ...approvedMonths("2025-09", "2026-07").map((month): MonthlyReport => ({
    id: `r-t2-${month}`, traineeId: "t2", month, taskIds: [], study: [], sessions: [], gaps: [], summary: "", status: "approved", submittedAt: `${addMonths(month, 1)}-07`,
  })),
  ...approvedMonths("2025-06", "2026-10").map((month): MonthlyReport => ({
    id: `r-t6-${month}`, traineeId: "t6", month, taskIds: [], study: [],
    sessions: [{ id: `s6-${month}`, najizRef: `JD-58${month.slice(5)}-77`, date: `${month}-15`, court: "محكمة الأحوال الشخصية بجدة", role: "listener", planItemId: "i1", check: "unavailable", checkNote: "الحضور بصفة مستمع لا يُسجَّل بالاسم." }],
    gaps: [], summary: "", status: month === "2026-10" ? "submitted" : "approved", submittedAt: `${addMonths(month, 1)}-09`,
  })),
];

export const TASKS: Task[] = [
  { id: "k1", traineeId: "t1", planItemId: "i3", title: "إعداد لائحة اعتراض في دعوى تجارية (قضية مؤسسة البناء الحديث)", due: "2026-11-18", dueTime: "14:00", status: "done", month: "2026-11", submittedAt: "2026-11-17T11:20:00Z", submission: { note: "اللائحة مرفقة، وأضفت سوابق الدائرة التجارية الثالثة.", file: "لائحة-اعتراض.pdf" } },
  { id: "k2", traineeId: "t1", planItemId: "i4", title: "حضور جلسة المرافعة في المحكمة التجارية بجدة", due: "2026-11-23", dueTime: "09:30", status: "done", month: "2026-11", najizRef: "JD-4471-20644", submittedAt: "2026-11-23T06:10:00Z", submission: { note: "حضرت بصفة مساعد. أُجّلت الجلسة لتقديم مستند." } },
  { id: "k3", traineeId: "t1", planItemId: "i7", title: "دراسة نظام المعاملات المدنية: الباب الأول", due: "2026-11-30", dueTime: "23:59", status: "done", month: "2026-11", submittedAt: "2026-11-29T19:00:00Z", submission: { note: "ملخص من 4 صفحات." } },
  { id: "k4", traineeId: "t1", planItemId: "i2", title: "المرافعة في جلسة تنفيذ تحت إشراف المحامي", due: "2026-12-14", dueTime: "10:00", status: "assigned", month: "2026-12", priority: "high", assignedAt: "2026-12-01T08:00:00Z", najizRef: "JD-4471-22810", brief: "راجع ملف التنفيذ رقم 118 قبل الجلسة بيومين، وجهّز نقاط المرافعة." },
  { id: "k6", traineeId: "t1", planItemId: "i3", title: "مذكرة رد في دعوى عمالية (مكتب ميثاق)", due: "2026-12-09", dueTime: "12:00", status: "in_progress", month: "2026-12", priority: "high", assignedAt: "2026-12-02T08:00:00Z", startedAt: "2026-12-03T09:10:00Z", brief: "بإشراف أ. بدر العتيبي ضمن التدريب التكميلي العمالي." },
  { id: "k7", traineeId: "t1", planItemId: "i4", title: "حضور جلسة في المحكمة التجارية بجدة", due: "2026-12-08", dueTime: "09:00", status: "assigned", month: "2026-12", assignedAt: "2026-12-03T08:00:00Z", najizRef: "JD-4471-22604" },
  { id: "k8", traineeId: "t1", planItemId: "i8", title: "قراءة لائحة السلوك المهني للمحامين وتلخيصها", due: "2026-12-04", dueTime: "17:00", status: "in_progress", month: "2026-12", assignedAt: "2026-11-27T08:00:00Z", startedAt: "2026-11-30T15:00:00Z" },
  { id: "k9", traineeId: "t1", planItemId: "i3", title: "صياغة عقد توريد لعميل المكتب", due: "2026-12-05", dueTime: "16:00", status: "done", month: "2026-12", assignedAt: "2026-11-30T08:00:00Z", submittedAt: "2026-12-05T12:30:00Z", submission: { note: "النسخة الأولى من العقد، وفيها ثلاث نقاط تحتاج قرارك.", file: "عقد-توريد-v1.docx" } },
  { id: "k10", traineeId: "t1", planItemId: "i3", title: "مذكرة دفاع في دعوى تجارية (مؤسسة الوفاق)", due: "2026-10-21", dueTime: "12:00", status: "approved", month: "2026-10", submittedAt: "2026-10-20T09:00:00Z", submission: { note: "المذكرة النهائية بعد ملاحظاتك." } },
  { id: "k11", traineeId: "t1", planItemId: "i4", title: "حضور جلسة في المحكمة التجارية بجدة", due: "2026-10-12", dueTime: "09:00", status: "approved", month: "2026-10", submittedAt: "2026-10-12T08:00:00Z", submission: { note: "حضرت بصفة مساعد." } },
  { id: "k5", traineeId: "t3", planItemId: "i3", title: "إعداد مذكرة جوابية في دعوى عقارية", due: "2026-12-10", dueTime: "13:00", status: "assigned", month: "2026-12", assignedAt: "2026-12-02T08:00:00Z" },
  ...licensingTasks(),
];

/** Najiz session records available through the proposed integration (minimum fields only). */
export const NAJIZ_SESSIONS: NajizSessionRecord[] = [
  ...LICENSING_SESSIONS.map((x) => ({ ref: x.najizRef, date: x.date, court: x.court, attendees: [{ traineeId: "t10", capacity: (x.role === "pleading" ? "pleading" : "assisting") as "assisting" | "pleading" }] })),
  { ref: "JD-4471-20519", date: "2026-11-09", court: "المحكمة التجارية بجدة", attendees: [{ traineeId: "t1", capacity: "assisting" }] },
  { ref: "JD-4471-20644", date: "2026-11-23", court: "المحكمة التجارية بجدة", attendees: [{ traineeId: "t1", capacity: "assisting" }] },
  { ref: "JD-4471-21002", date: "2026-11-26", court: "المحكمة العامة بجدة", attendees: [] },
  { ref: "JD-4471-21310", date: "2026-11-17", court: "المحكمة العمالية بجدة", attendees: [{ traineeId: "t1", capacity: "assisting" }] },
];

/** Supplementary placements under tripartite agreements, approved by the authority, for year-one case types the trainee's office does not practise. */
const SIGNED = { home: true, host: true, trainee: true, conflictCleared: true };
const nfz = (n: number) => `NFZ-${String(4410000 + n * 7919).slice(0, 7)}`;
const OFFICE_SIGNER: Record<string, [string, string]> = { o1: ["خالد المالكي", "المحامي المشرف · مكتب أركان العدل للمحاماة"], o2: ["منيرة الدوسري", "المحامية المشرفة · شركة مِرسال للمحاماة والاستشارات"], o5: ["بدر العتيبي", "المحامي المشرف · مكتب ميثاق للمحاماة"] };
const TRAINEE_NAME: Record<string, string> = { t1: "نورة القحطاني", t3: "لمى الزهراني", t10: "ماجد الشهراني" };
/** Signatures and a cleared register for an agreement signed before it started. */
function signed(p: Omit<Placement, "agreement" | "signatures" | "conflict">, n: number): Placement {
  const day = (k: number) => new Date(new Date(`${p.from}T09:00:00Z`).getTime() - k * 864e5).toISOString();
  const register: ConflictRegister = {
    submittedBy: OFFICE_SIGNER[p.hostOfficeId][0], submittedAt: day(12), checkedAgainst: "مكتب أركان العدل للمحاماة",
    entries: conflictCheck(HOST_CASES[p.hostOfficeId] ?? [], OFFICE_CLIENTS.o1).map((e) => e.match === "potential" ? { ...e, resolution: "excluded" as const, note: "لا يحضر المتدرب هذه القضية ولا يطّلع على ملفها." } : e),
    reviewedBy: "ريم السبيعي", reviewedAt: day(9),
  };
  return {
    ...p, agreement: SIGNED, conflict: register,
    signatures: {
      home: { by: OFFICE_SIGNER.o1[0], title: OFFICE_SIGNER.o1[1], at: day(14), ref: nfz(n) },
      trainee: { by: TRAINEE_NAME[p.traineeId], title: "محامٍ متدرب", at: day(13), ref: nfz(n + 1) },
      host: { by: OFFICE_SIGNER[p.hostOfficeId][0], title: OFFICE_SIGNER[p.hostOfficeId][1], at: day(11), ref: nfz(n + 2) },
    },
  };
}
export const PLACEMENTS: Placement[] = [
  signed({ id: "pl1", traineeId: "t1", hostOfficeId: "o2", hostSupervisor: "منيرة الدوسري", caseType: "family", planItemId: "i6", from: "2026-06-01", to: "2026-08-31", status: "done", assignedBy: "ريم السبيعي" }, 1),
  signed({ id: "pl2", traineeId: "t1", hostOfficeId: "o5", hostSupervisor: "بدر العتيبي", caseType: "labor", planItemId: "i5", from: "2026-11-01", to: "2026-12-31", status: "active", assignedBy: "ريم السبيعي" }, 4),
  signed({ id: "pl-t10-family", traineeId: "t10", hostOfficeId: "o2", hostSupervisor: "منيرة الدوسري", caseType: "family", planItemId: "i6", from: "2025-01-01", to: "2025-02-28", status: "done", assignedBy: "ريم السبيعي" }, 7),
  signed({ id: "pl-t10-criminal", traineeId: "t10", hostOfficeId: "o2", hostSupervisor: "منيرة الدوسري", caseType: "criminal", planItemId: "i9", from: "2025-03-01", to: "2025-04-30", status: "done", assignedBy: "ريم السبيعي" }, 10),
  signed({ id: "pl-t10-labor", traineeId: "t10", hostOfficeId: "o5", hostSupervisor: "بدر العتيبي", caseType: "labor", planItemId: "i5", from: "2025-05-01", to: "2025-06-30", status: "done", assignedBy: "ريم السبيعي" }, 13),
  signed({ id: "pl-t10-admin", traineeId: "t10", hostOfficeId: "o5", hostSupervisor: "بدر العتيبي", caseType: "administrative", planItemId: "i10", from: "2025-07-01", to: "2025-08-31", status: "done", assignedBy: "ريم السبيعي" }, 16),
  signed({ id: "pl3", traineeId: "t1", hostOfficeId: "o5", hostSupervisor: "بدر العتيبي", caseType: "administrative", planItemId: "i10", from: "2027-01-01", to: "2027-01-31", status: "scheduled", assignedBy: "ريم السبيعي" }, 19),
  // Sent by the authority on 1 Dec: the home office signed; the trainee and the host have not yet.
  {
    id: "pl4", traineeId: "t3", hostOfficeId: "o5", hostSupervisor: "بدر العتيبي", caseType: "labor", planItemId: "i5", from: "2027-01-01", to: "2027-02-28", status: "proposed", assignedBy: "ريم السبيعي",
    agreement: { home: true, host: false, trainee: false, conflictCleared: false },
    signatures: { home: { by: OFFICE_SIGNER.o1[0], title: OFFICE_SIGNER.o1[1], at: "2026-12-02T10:14:00Z", ref: nfz(22) } },
  },
];

/** Upcoming hearings where the office is counsel and the trainee is registered to attend (from Najiz). */
export interface NajizHearing { ref: string; traineeId: string; date: string; time: string; court: string; circuit: string; caseType: PracticeArea; planItemId: string; role: "assisting" | "pleading" }
export const NAJIZ_UPCOMING: NajizHearing[] = [
  { ref: "JD-4471-22604", traineeId: "t1", date: "2026-12-08", time: "09:00", court: "المحكمة التجارية بجدة", circuit: "الدائرة التجارية الثالثة", caseType: "commercial", planItemId: "i4", role: "assisting" },
  { ref: "JD-4471-22711", traineeId: "t1", date: "2026-12-10", time: "11:30", court: "المحكمة العمالية بجدة", circuit: "الدائرة العمالية الأولى", caseType: "labor", planItemId: "i5", role: "assisting" },
  { ref: "JD-4471-22810", traineeId: "t1", date: "2026-12-14", time: "10:00", court: "محكمة التنفيذ بجدة", circuit: "دائرة التنفيذ الثانية", caseType: "enforcement", planItemId: "i2", role: "pleading" },
  { ref: "JD-4471-22955", traineeId: "t1", date: "2026-12-17", time: "08:30", court: "المحكمة العمالية بجدة", circuit: "الدائرة العمالية الثانية", caseType: "labor", planItemId: "i5", role: "assisting" },
  { ref: "JD-4471-23020", traineeId: "t3", date: "2026-12-09", time: "10:30", court: "المحكمة العامة بجدة", circuit: "الدائرة العقارية", caseType: "real_estate", planItemId: "i1", role: "assisting" },
];

/** Theoretical tracks, module by module (readiness track). */
export const TRACK_MODULES: TrackModule[] = [
  ...["نظام المحاماة ولائحته التنفيذية", "أخلاقيات المهنة وآدابها", "نظام المرافعات الشرعية", "نظام الإثبات", "نظام المعاملات المدنية",
    "نظام الإجراءات الجزائية", "نظام العمل والقضاء العمالي", "نظام التنفيذ", "صياغة اللوائح والمذكرات", "المهارات العملية في الترافع"]
    .map((title, i): TrackModule => ({ id: `sba-${i + 1}`, track: "sba", title, hours: 10 })),
  ...["المدخل إلى العمل المهني للمحامي", "الأنظمة الإجرائية", "التطبيقات القضائية في الأحوال الشخصية", "التطبيقات القضائية التجارية",
    "القضاء الإداري", "الإجراءات الجزائية", "الإثبات والبينات", "التنفيذ", "الصياغة القانونية", "آداب المهنة"]
    .map((title, i): TrackModule => ({ id: `jtc-${i + 1}`, track: "jtc", title, hours: 10 })),
];

/** Licence applications. The trainee at licensing has everything in place and has not started the request. */
export const LICENCE_APPS: LicenceApplication[] = [
  { id: "la-t10", traineeId: "t10", step: "ready", createdAt: "2026-11-20T09:00:00Z", criminalRecordRef: "MOJ-CR-26-118204" },
];

/** Regions for the capacity map. Base figures cover offices not listed individually; the store adds live seats and registry. */
export interface RegionCapacity { id: string; name: string; cities: string[]; col: number; row: number; seekers: number; seats: number; freeSlots: number; offices: number; areas: Partial<Record<PracticeArea, [number, number]>> }
export const REGIONS: RegionCapacity[] = [
  { id: "tabuk", name: "تبوك", cities: ["تبوك"], col: 0, row: 0, seekers: 38, seats: 6, freeSlots: 14, offices: 21, areas: { commercial: [2, 15], family: [2, 11], labor: [1, 7], criminal: [1, 5] } },
  { id: "jouf", name: "الجوف", cities: ["سكاكا"], col: 1, row: 0, seekers: 24, seats: 3, freeSlots: 9, offices: 12, areas: { family: [1, 9], commercial: [1, 8], labor: [1, 7] } },
  { id: "north", name: "الحدود الشمالية", cities: ["عرعر"], col: 2, row: 0, seekers: 19, seats: 2, freeSlots: 6, offices: 9, areas: { family: [1, 8], commercial: [1, 6], criminal: [0, 5] } },
  { id: "madinah", name: "المدينة المنورة", cities: ["المدينة المنورة"], col: 0, row: 1, seekers: 96, seats: 19, freeSlots: 41, offices: 64, areas: { commercial: [6, 30], family: [5, 27], labor: [4, 21], real_estate: [2, 10], criminal: [2, 8] } },
  { id: "hail", name: "حائل", cities: ["حائل"], col: 1, row: 1, seekers: 33, seats: 5, freeSlots: 12, offices: 18, areas: { family: [2, 12], commercial: [2, 11], labor: [1, 10] } },
  { id: "qassim", name: "القصيم", cities: ["بريدة"], col: 2, row: 1, seekers: 71, seats: 12, freeSlots: 27, offices: 43, areas: { commercial: [4, 22], family: [4, 20], labor: [2, 16], real_estate: [2, 13] } },
  { id: "eastern", name: "المنطقة الشرقية", cities: ["الدمام", "الخبر"], col: 3, row: 1, seekers: 182, seats: 44, freeSlots: 78, offices: 141, areas: { commercial: [16, 58], labor: [13, 49], enforcement: [6, 25], family: [5, 30], administrative: [4, 20] } },
  { id: "makkah", name: "مكة المكرمة", cities: ["جدة", "مكة المكرمة"], col: 0, row: 2, seekers: 251, seats: 58, freeSlots: 112, offices: 226, areas: { commercial: [20, 82], labor: [12, 55], family: [10, 50], real_estate: [8, 34], criminal: [5, 30] } },
  { id: "bahah", name: "الباحة", cities: ["الباحة"], col: 1, row: 2, seekers: 17, seats: 2, freeSlots: 5, offices: 8, areas: { family: [1, 7], commercial: [1, 6], criminal: [0, 4] } },
  { id: "riyadh", name: "الرياض", cities: ["الرياض"], col: 2, row: 2, seekers: 344, seats: 97, freeSlots: 163, offices: 389, areas: { commercial: [34, 120], labor: [22, 78], administrative: [14, 52], real_estate: [12, 44], criminal: [8, 50] } },
  { id: "jazan", name: "جازان", cities: ["جازان"], col: 0, row: 3, seekers: 64, seats: 7, freeSlots: 16, offices: 23, areas: { family: [3, 26], criminal: [2, 18], commercial: [2, 20] } },
  { id: "asir", name: "عسير", cities: ["أبها"], col: 1, row: 3, seekers: 79, seats: 11, freeSlots: 24, offices: 39, areas: { family: [4, 28], commercial: [3, 25], labor: [2, 14], criminal: [2, 12] } },
  { id: "najran", name: "نجران", cities: ["نجران"], col: 2, row: 3, seekers: 28, seats: 3, freeSlots: 8, offices: 11, areas: { family: [1, 11], commercial: [1, 10], criminal: [1, 7] } },
];

export const JUSTIFICATIONS: Justification[] = [];

/** Correspondence already on file. */
export const THREADS: Thread[] = [
  { id: "th-t2", kind: "justification", subject: "تبرير انقطاع التقارير: أغسطس إلى أكتوبر 2026", traineeId: "t2", officeId: "o2", parties: ["trainee", "office"], createdAt: "2026-11-12T08:30:00Z", createdBy: "ريم السبيعي", dueAt: "2026-11-19", status: "answered" },
  { id: "th-t3", kind: "general", subject: "تذكير: تقرير أكتوبر 2026 لم يصل", traineeId: "t3", officeId: "o1", parties: ["trainee", "office"], createdAt: "2026-11-11T06:00:00Z", createdBy: "مِراس", status: "open" },
  { id: "th-t1-family", kind: "general", subject: "قضايا الأحوال الشخصية: فترة إضافية", traineeId: "t1", officeId: "o1", parties: ["trainee", "office"], createdAt: "2026-09-03T09:00:00Z", createdBy: "ريم السبيعي", status: "open" },
];
export const MESSAGES: Message[] = [
  { id: "m1", threadId: "th-t2", from: "ريم السبيعي", role: "authority", at: "2026-11-12T08:30:00Z", kind: "request", body: "لم تصل تقارير أغسطس وسبتمبر وأكتوبر 2026. نطلب من المتدرب ومن المكتب توضيح السبب خلال 7 أيام. التبرير يوقف التصعيد، ولا يُحذف شيء من السجل." },
  { id: "m2", threadId: "th-t2", from: "منيرة الدوسري", role: "office", at: "2026-11-14T11:05:00Z", kind: "statement", body: "لم يحضر المتدرب إلى المكتب منذ 18 سبتمبر. اتصلنا به مرتين وأرسلنا خطابًا بالبريد المسجّل دون رد. عقده ما زال ساريًا في قوى، ونستمر في صرف المكافأة.", attachment: "خطاب-المكتب-2026-10.pdf" },
  { id: "m3", threadId: "th-t3", from: "مِراس", role: "authority", at: "2026-11-11T06:00:00Z", kind: "message", body: "مضى موعد تقرير أكتوبر 2026 (10 نوفمبر). أرسل التقرير من «التقرير الشهري»، أو أرسل تبريرًا إن كان لديك عذر." },
  { id: "m4", threadId: "th-t1-family", from: "ريم السبيعي", role: "authority", at: "2026-09-03T09:00:00Z", kind: "message", body: "انتهت فترة الأحوال الشخصية لدى شركة مِرسال في 31 أغسطس بثلاث قضايا من أربع. ستقترح الهيئة فترة إضافية قصيرة قبل نهاية السنة الأولى لإكمال القضية الرابعة." },
];
export const CONTACTS: Contact[] = [];

export const INSPECTIONS: Inspection[] = [
  { id: "v1", officeId: "o5", inspectorId: "insp-1", reason: "زيارة دورية لمكتب مضيف: يستقبل متدربين زائرين في التدريب التكميلي", riskAtAssign: 15, date: "2026-12-07", status: "scheduled", checklist: [] },
  { id: "v-o2", officeId: "o2", inspectorId: "insp-1", reason: "زيارة دورية", riskAtAssign: 25, date: "2026-09-20", status: "done", outcome: "notes", findings: "سجل المشرف لا يذكر المتدربة الزائرة في فترة الأحوال الشخصية. طُلب تحديثه خلال أسبوعين.", checklist: [], requests: ["سجل المشرف محدّثًا"], decision: { by: "ريم السبيعي", at: "2026-09-23T09:00:00Z", action: "notice" } },
  { id: "v-o5", officeId: "o5", inspectorId: "insp-1", reason: "زيارة قبل اعتماد المكتب مضيفًا", riskAtAssign: 5, date: "2026-03-02", status: "done", outcome: "compliant", findings: "سجل التعارض محدّث، وإقرار السرية جاهز للمتدربين الزائرين.", checklist: [], decision: { by: "ريم السبيعي", at: "2026-03-04T09:00:00Z", action: "close" } },
  { id: "v0", officeId: "o1", inspectorId: "insp-1", reason: "زيارة دورية", riskAtAssign: 10, date: "2026-06-14", status: "done", outcome: "compliant", findings: "الخطة معلّقة ومحدّثة، وملفات المتدربين مكتملة.", checklist: [], decision: { by: "ريم السبيعي", at: "2026-06-16T09:00:00Z", action: "close" } },
];

export const INVITATIONS: Invitation[] = [];

export const MATCH_ROUNDS: MatchRound[] = [{
  id: "mr-2027q1", title: "دورة المطابقة — الربع الأول 2027", opensAt: "2026-12-01", closesAt: "2026-12-20", status: "ranking",
  traineeRanks: { t4: ["seat1", "seat2"], t5: ["seat2", "seat4"], t7: ["seat3"], t8: ["seat4", "seat2"], t9: ["seat1", "seat3"] },
  seatRanks: { seat1: ["t9", "t4"], seat2: ["t5", "t8", "t4"], seat3: ["t7", "t9"], seat4: ["t8", "t5"] },
}];

/** Checklist sections, in the order the inspector walks the office. Indexes point into INSPECTION_CHECKLIST. */
export const INSPECTION_SECTIONS: { title: string; items: number[] }[] = [
  { title: "الخطة والمهام", items: [0, 1] },
  { title: "الحضور والجلسات", items: [2, 7] },
  { title: "العقد والساعات", items: [3, 4] },
  { title: "الإشراف", items: [5, 6] },
  { title: "التدريب التكميلي", items: [8] },
];

export const INSPECTION_CHECKLIST = [
  "خطة التدريب المعتمدة متاحة ويطّلع عليها المتدرب",
  "المهام المسندة مرتبطة ببنود الخطة",
  "المتدرب يحضر الجلسات بحسب الخطة",
  "ساعات العمل لا تقل عن الحد الأدنى ولا تتجاوز العقد",
  "عقد العمل ساري ومسجّل",
  "المشرف متاح للمتدرب ويراجع عمله",
  "عدد المتدربين لا يتجاوز الحد المسموح للمشرف",
  "متدربو السنة الأولى يحضرون كل أنواع القضايا في الخطة، لدى المكتب أو بتدريب تكميلي باتفاقية ثلاثية معتمدة",
  "إن كان المكتب مضيفًا: المتدرب الزائر مسجّل في سجل المشرف، ووقّع إقرار السرية، ولم يحضر قضية يمثل فيها المكتب طرفًا ضد عملاء مكتبه",
];

/** Circulars from the authority. Numbers and dates are invented. */
export const CIRCULARS: Circular[] = [
  {
    id: "c1", no: "ت/1448/112", title: "موعد رفع التقرير الشهري لشهر نوفمبر", audience: "trainee", publishedAt: "2026-12-01T08:00:00Z",
    body: "يُرفع تقرير شهر نوفمبر عبر المنصة، وتُسجَّل فيه الجلسات بأرقامها في ناجز ليجري التحقق منها. التقرير الذي يصل بعد الموعد يُطلب له توضيح، ولا يُحذف شيء من السجل.",
    basis: "وفق المادة 31 من اللائحة التنفيذية لنظام المحاماة", action: { text: "ارفع تقرير نوفمبر", by: "2026-12-10" }, readBy: {},
  },
  {
    id: "c2", no: "ت/1448/109", title: "فتح جولة المطابقة للربع الأول 2027", audience: "all", publishedAt: "2026-11-24T08:00:00Z",
    body: "تُنشر شروط المقاعد قبل المقابلات ولا تتغير بعد المطابقة. على المكاتب نشر مقاعدها، وعلى الخريجين ترتيب اختياراتهم قبل إغلاق الجولة.",
    action: { text: "انشر المقاعد أو رتّب اختياراتك", by: "2026-12-20" }, readBy: { "acc-office": "2026-11-24T10:12:00Z" },
  },
  {
    id: "c3", no: "ت/1448/104", title: "تحديث نموذج الإقرار بإتمام التدريب", audience: "office", publishedAt: "2026-11-10T08:00:00Z",
    body: "يوقّع المشرف الإقرار بإتمام التدريب من صفحة طلبات الرخصة مباشرة، ولا يُقبل الإقرار الورقي بعد صدور هذا التعميم.",
    basis: "وفق المادة 34 من اللائحة التنفيذية لنظام المحاماة", readBy: {},
  },
];

export const REQUESTS: SupportRequest[] = [
  {
    id: "rq1", no: "REQ-26-0418", accountId: "acc-trainee", fromName: "نورة القحطاني", fromRole: "trainee", category: "placement",
    subject: "تعديل تاريخ بدء التدريب التكميلي في القضاء الإداري", createdAt: "2026-12-02T09:20:00Z", dueBy: "2026-12-07", status: "in_review",
    events: [
      { at: "2026-12-02T09:20:00Z", by: "نورة القحطاني", role: "trainee", text: "أرجو تأجيل بدء التدريب التكميلي أسبوعًا لتعارضه مع جلسة تنفيذ مسجّلة باسمي.", status: "open" },
      { at: "2026-12-03T11:05:00Z", by: "ريم السبيعي", role: "authority", text: "استلمنا طلبك ونراجعه مع المكتب المستضيف.", status: "in_review" },
    ],
  },
  {
    id: "rq2", no: "REQ-26-0402", accountId: "acc-office", fromName: "خالد المالكي", fromRole: "office", category: "plan",
    subject: "إضافة بند صياغة العقود التجارية إلى الخطة المعتمدة", createdAt: "2026-11-27T13:00:00Z", dueBy: "2026-12-02", status: "closed",
    events: [
      { at: "2026-11-27T13:00:00Z", by: "خالد المالكي", role: "office", text: "نطلب إضافة بند صياغة العقود التجارية للسنة الثانية.", status: "open" },
      { at: "2026-11-30T10:00:00Z", by: "ريم السبيعي", role: "authority", text: "أُضيف البند إلى الخطة p1 بعد المراجعة.", status: "closed" },
    ],
  },
];

/** Office hearings on Najiz for the coming weeks, with the trainees registered to attend. */
export const OFFICE_HEARINGS: OfficeHearing[] = [
  ...NAJIZ_UPCOMING.map((h): OfficeHearing => ({ ref: h.ref, officeId: "o1", date: h.date, time: h.time, court: h.court, circuit: h.circuit, caseType: h.caseType, traineeIds: [h.traineeId] })),
  { ref: "JD-4471-22650", officeId: "o1", date: "2026-12-09", time: "09:30", court: "المحكمة التجارية بجدة", circuit: "الدائرة التجارية الأولى", caseType: "commercial", traineeIds: [] },
  { ref: "JD-4471-22777", officeId: "o1", date: "2026-12-15", time: "12:00", court: "المحكمة العامة بجدة", circuit: "الدائرة العقارية", caseType: "real_estate", traineeIds: [] },
  { ref: "JD-4471-23102", officeId: "o1", date: "2026-12-22", time: "10:00", court: "محكمة التنفيذ بجدة", circuit: "دائرة التنفيذ الأولى", caseType: "enforcement", traineeIds: [] },
];

/** Files already on record. The text is what the viewer shows; the bytes of seeded files are not stored in the browser. */
export const ATTACHMENTS: Attachment[] = [
  { id: "at-k1-1", docId: "doc-k1", refId: "task:k1", name: "لائحة-اعتراض.pdf", size: 182_400, mime: "application/pdf", version: 1, by: "نورة القحطاني", role: "trainee", at: "2026-11-15T09:40:00Z", note: "المسودة الأولى", status: "returned", reviewedBy: "خالد المالكي", reviewedAt: "2026-11-16T07:30:00Z", reviewNote: "أضف سوابق الدائرة التجارية الثالثة في الدفع الثاني.",
    excerpt: "لائحة اعتراض\nعلى الحكم الصادر في الدعوى التجارية المقامة من مؤسسة البناء الحديث\n\nأولًا: الوقائع\nأقامت المدعية دعواها تطالب بقيمة أعمال توريد لم تُنفَّذ وفق العقد...\n\nثانيًا: أسباب الاعتراض\n1. الخطأ في تكييف العلاقة التعاقدية.\n2. عدم الالتفات إلى محضر الاستلام." },
  { id: "at-k1-2", docId: "doc-k1", refId: "task:k1", name: "لائحة-اعتراض.pdf", size: 214_900, mime: "application/pdf", version: 2, by: "نورة القحطاني", role: "trainee", at: "2026-11-17T11:20:00Z", note: "أضفت سوابق الدائرة التجارية الثالثة.", status: "submitted",
    excerpt: "لائحة اعتراض\nعلى الحكم الصادر في الدعوى التجارية المقامة من مؤسسة البناء الحديث\n\nأولًا: الوقائع\nأقامت المدعية دعواها تطالب بقيمة أعمال توريد لم تُنفَّذ وفق العقد...\n\nثانيًا: أسباب الاعتراض\n1. الخطأ في تكييف العلاقة التعاقدية.\n2. عدم الالتفات إلى محضر الاستلام.\n3. استقرت الدائرة التجارية الثالثة على أن محضر الاستلام الموقّع قرينة على التنفيذ." },
  { id: "at-k9-1", docId: "doc-k9", refId: "task:k9", name: "عقد-توريد-v1.docx", size: 48_300, mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", version: 1, by: "نورة القحطاني", role: "trainee", at: "2026-12-05T12:30:00Z", note: "ثلاث نقاط تحتاج قرارك (مذكورة في الصفحة الأخيرة).", status: "submitted",
    excerpt: "عقد توريد\n\nالمادة 1: محل العقد\nيلتزم المورّد بتوريد المواد المبينة في الملحق (أ) وفق المواصفات المتفق عليها.\n\nالمادة 4: مدة التوريد\n[نقطة للقرار: هل تُحسب المدة من توقيع العقد أم من أمر الشراء؟]\n\nالمادة 9: غرامة التأخير\n[نقطة للقرار: سقف الغرامة 10% أم 15%؟]" },
  { id: "at-lic-t10-1", docId: "doc-lic-t10-deg", refId: "licence:t10", name: "شهادة-البكالوريوس.pdf", size: 412_000, mime: "application/pdf", version: 1, by: "ماجد الشهراني", role: "trainee", at: "2026-11-20T09:10:00Z", note: "مصدّقة من الجامعة.", status: "submitted",
    excerpt: "شهادة البكالوريوس\n\nتشهد كلية الحقوق بأن الطالب ماجد الشهراني أتمّ متطلبات درجة البكالوريوس في القانون بتقدير جيد جدًا مرتفع.\n\nتاريخ التخرج: 2024" },
  { id: "at-m2-1", docId: "doc-m2", refId: "message:m2", name: "خطاب-المكتب-2026-10.pdf", size: 96_100, mime: "application/pdf", version: 1, by: "منيرة الدوسري", role: "office", at: "2026-11-14T11:05:00Z", status: "submitted",
    excerpt: "خطاب مسجّل\nالتاريخ: 12 أكتوبر 2026\n\nنفيدكم بأنكم لم تحضروا إلى المكتب منذ 18 سبتمبر 2026، ونأمل التواصل معنا خلال سبعة أيام من تاريخه لتنظيم استمرار التدريب." },
  { id: "at-pl2-1", docId: "doc-pl2", refId: "placement:pl2", name: "اتفاقية-التدريب-التكميلي.pdf", size: 131_000, mime: "application/pdf", version: 1, by: "ريم السبيعي", role: "authority", at: "2026-10-25T10:00:00Z", status: "approved", reviewedBy: "ريم السبيعي", reviewedAt: "2026-10-28T10:00:00Z",
    excerpt: "اتفاقية تدريب تكميلي ثلاثية\nالمكتب الأصلي، المكتب المضيف، المتدرب\n\nيبقى المكتب الأصلي صاحب العمل ويصرف المكافأة. يوقّع المشرف المضيف على الجلسات المحضورة. يلتزم المتدرب بالسرية." },
  { id: "at-v-o2-1", docId: "doc-v-o2", refId: "inspection:v-o2", name: "محضر-الزيارة.pdf", size: 77_500, mime: "application/pdf", version: 1, by: "ياسر البقمي", role: "inspector", at: "2026-09-20T13:00:00Z", status: "approved", reviewedBy: "ريم السبيعي", reviewedAt: "2026-09-22T09:00:00Z",
    excerpt: "محضر زيارة ميدانية\nالمكتب: شركة مِرسال للمحاماة والاستشارات\nالتاريخ: 20 سبتمبر 2026\n\nالملاحظة: سجل المشرف لا يذكر المتدربين بالاسم في جلسات أغسطس." },
];
