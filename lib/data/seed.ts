// Initial data. Names, offices and references are fictional. Do not add real people, firms or IDs.
import type {
  Account, Contact, Inspection, Invitation, Justification, LearningModule, MatchRound,
  MonthlyReport, Office, Placement, Plan, Seat, Supervisor, Task, Trainee,
} from "@/lib/domain/types";
import type { NajizSessionRecord } from "@/lib/domain/rules";
import { addMonths } from "@/lib/domain/rules";

export const ACCOUNTS: Account[] = [
  { id: "acc-trainee", role: "trainee", name: "نورة القحطاني", title: "محامية متدربة", orgName: "مكتب أركان العدل للمحاماة", refId: "t1" },
  { id: "acc-graduate", role: "trainee", name: "عبدالرحمن الحارثي", title: "خريج قانون", orgName: "يبحث عن مقعد تدريب", refId: "t4" },
  { id: "acc-office", role: "office", name: "خالد المالكي", title: "محامٍ مشرف", orgName: "مكتب أركان العدل للمحاماة", refId: "s1" },
  { id: "acc-authority", role: "authority", name: "ريم السبيعي", title: "مختصة متابعة التدريب", orgName: "الإدارة العامة لشؤون المتدربين", refId: "staff-1" },
  { id: "acc-inspector", role: "inspector", name: "ياسر البقمي", title: "مفتش ميداني", orgName: "إدارة الرقابة الميدانية — جدة", refId: "insp-1" },
];

export const OFFICES: Office[] = [
  { id: "o1", name: "مكتب أركان العدل للمحاماة", city: "جدة", practiceAreas: ["commercial", "real_estate", "enforcement", "general"], licenceNo: "41/7782", badge: "accredited", lastInspection: { date: "2026-06-14", outcome: "compliant" } },
  { id: "o2", name: "شركة مِرسال للمحاماة والاستشارات", city: "جدة", practiceAreas: ["family", "criminal", "general"], licenceNo: "41/9120", hosting: { capacity: 2 } },
  { id: "o3", name: "مكتب نصّ وبيّنة للمحاماة", city: "الرياض", practiceAreas: ["commercial", "labor", "administrative"], licenceNo: "11/3305", badge: "accredited" },
  { id: "o4", name: "مكتب الركن الوثيق للمحاماة", city: "الدمام", practiceAreas: ["labor", "family", "enforcement"], licenceNo: "31/1418" },
  { id: "o5", name: "مكتب ميثاق للمحاماة", city: "جدة", practiceAreas: ["labor", "administrative", "criminal"], licenceNo: "41/6631", badge: "accredited", hosting: { capacity: 3 } },
];

export const SUPERVISORS: Supervisor[] = [
  { id: "s1", officeId: "o1", name: "خالد المالكي", yearsPractice: 11, traineeCap: 4 },
  { id: "s2", officeId: "o2", name: "منيرة الدوسري", yearsPractice: 6, traineeCap: 3 },
  { id: "s3", officeId: "o3", name: "سلطان العمري", yearsPractice: 14, traineeCap: 5 },
  { id: "s4", officeId: "o4", name: "هند الغامدي", yearsPractice: 8, traineeCap: 3 },
  { id: "s5", officeId: "o5", name: "بدر العتيبي", yearsPractice: 9, traineeCap: 4 },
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

const base = (id: string, name: string, city: string, extra: Partial<Trainee>): Trainee => ({
  id, name, city, nationalIdMasked: `1•••••••${10 + ((Number(id.slice(1)) * 37) % 89)}`,
  degree: "بكالوريوس القانون", graduationYear: 2025, skills: [], interests: [], courses: [],
  availability: "now", registryVisible: true, stage: "graduate", theoretical: { track: "none", progressPct: 0 }, ...extra,
});

export const TRAINEES: Trainee[] = [
  base("t1", "نورة القحطاني", "جدة", {
    degree: "بكالوريوس القانون — جامعة الملك عبدالعزيز", graduationYear: 2024, gpa: "4.21 / 5",
    skills: ["صياغة العقود", "البحث النظامي", "الإنجليزية القانونية"], interests: ["commercial", "labor"],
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
  base("t9", "مشاعل الرشيدي", "جدة", {
    degree: "بكالوريوس القانون — جامعة الملك عبدالعزيز", gpa: "4.40 / 5", skills: ["الأنظمة العقارية", "التنفيذ", "صياغة العقود"],
    interests: ["real_estate", "enforcement", "commercial"], theoretical: { track: "sba", progressPct: 80 },
  }),
];

export const SEATS: Seat[] = [
  { id: "seat1", officeId: "o1", supervisorId: "s1", city: "جدة", practiceAreas: ["commercial", "real_estate"], hoursPerWeek: 40, stipend: 4500, planId: "p1", openings: 1, publishedAt: "2026-11-20", closesAt: "2026-12-31", requirements: ["بكالوريوس قانون أو شريعة", "التفرغ الكامل"] },
  { id: "seat2", officeId: "o3", supervisorId: "s3", city: "الرياض", practiceAreas: ["labor", "administrative"], hoursPerWeek: 40, stipend: 5000, planId: "p1", openings: 2, publishedAt: "2026-11-25", closesAt: "2026-12-31", requirements: ["بكالوريوس قانون أو أنظمة"] },
  { id: "seat3", officeId: "o2", supervisorId: "s2", city: "جدة", practiceAreas: ["family", "criminal"], hoursPerWeek: 35, stipend: 3000, planId: "p1", openings: 1, publishedAt: "2026-11-28", closesAt: "2026-12-31", requirements: ["بكالوريوس شريعة أو قانون"] },
  { id: "seat4", officeId: "o4", supervisorId: "s4", city: "الدمام", practiceAreas: ["labor", "enforcement"], hoursPerWeek: 40, stipend: 4000, planId: "p1", openings: 1, publishedAt: "2026-12-01", closesAt: "2026-12-31", requirements: ["بكالوريوس قانون"] },
];

// Months the main trainee has already reported and had approved (Jan 2026 → Oct 2026).
const approvedMonths = (from: string, to: string) => { const out: string[] = []; for (let m = from; m <= to; m = addMonths(m, 1)) out.push(m); return out; };

export const REPORTS: MonthlyReport[] = [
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
  { id: "k1", traineeId: "t1", planItemId: "i3", title: "إعداد لائحة اعتراض في دعوى تجارية (قضية مؤسسة البناء الحديث)", due: "2026-11-18", status: "done", month: "2026-11" },
  { id: "k2", traineeId: "t1", planItemId: "i4", title: "حضور جلسة المرافعة في المحكمة التجارية بجدة", due: "2026-11-23", status: "done", month: "2026-11" },
  { id: "k3", traineeId: "t1", planItemId: "i7", title: "دراسة نظام المعاملات المدنية: الباب الأول", due: "2026-11-30", status: "done", month: "2026-11" },
  { id: "k4", traineeId: "t1", planItemId: "i2", title: "المرافعة في جلسة تنفيذ تحت إشراف المحامي", due: "2026-12-14", status: "assigned", month: "2026-12" },
  { id: "k5", traineeId: "t3", planItemId: "i3", title: "إعداد مذكرة جوابية في دعوى عقارية", due: "2026-12-10", status: "assigned", month: "2026-12" },
];

/** Najiz session records available through the proposed integration (minimum fields only). */
export const NAJIZ_SESSIONS: NajizSessionRecord[] = [
  { ref: "JD-4471-20519", date: "2026-11-09", court: "المحكمة التجارية بجدة", attendees: [{ traineeId: "t1", capacity: "assisting" }] },
  { ref: "JD-4471-20644", date: "2026-11-23", court: "المحكمة التجارية بجدة", attendees: [{ traineeId: "t1", capacity: "assisting" }] },
  { ref: "JD-4471-21002", date: "2026-11-26", court: "المحكمة العامة بجدة", attendees: [] },
  { ref: "JD-4471-21310", date: "2026-11-17", court: "المحكمة العمالية بجدة", attendees: [{ traineeId: "t1", capacity: "assisting" }] },
];

/** Supplementary placements under tripartite agreements, approved by the authority, for year-one case types the trainee's office does not practise. */
const SIGNED = { home: true, host: true, trainee: true, conflictCleared: true };
export const PLACEMENTS: Placement[] = [
  { id: "pl1", traineeId: "t1", hostOfficeId: "o2", hostSupervisor: "منيرة الدوسري", caseType: "family", planItemId: "i6", from: "2026-06-01", to: "2026-08-31", status: "done", assignedBy: "ريم السبيعي", agreement: SIGNED },
  { id: "pl2", traineeId: "t1", hostOfficeId: "o5", hostSupervisor: "بدر العتيبي", caseType: "labor", planItemId: "i5", from: "2026-11-01", to: "2026-12-31", status: "active", assignedBy: "ريم السبيعي", agreement: SIGNED },
  { id: "pl3", traineeId: "t1", hostOfficeId: "o5", hostSupervisor: "بدر العتيبي", caseType: "administrative", planItemId: "i10", from: "2027-01-01", to: "2027-01-31", status: "scheduled", assignedBy: "ريم السبيعي", agreement: SIGNED },
];

export const JUSTIFICATIONS: Justification[] = [];
export const CONTACTS: Contact[] = [];

export const INSPECTIONS: Inspection[] = [
  { id: "v1", officeId: "o4", inspectorId: "insp-1", reason: "زيارة دورية: لم يُزر المكتب منذ أكثر من سنة", riskAtAssign: 20, date: "2026-12-07", status: "scheduled", checklist: [] },
  { id: "v0", officeId: "o1", inspectorId: "insp-1", reason: "زيارة دورية", riskAtAssign: 10, date: "2026-06-14", status: "done", outcome: "compliant", findings: "الخطة معلّقة ومحدّثة، وملفات المتدربين مكتملة.", checklist: [] },
];

export const INVITATIONS: Invitation[] = [];

export const MATCH_ROUNDS: MatchRound[] = [{
  id: "mr-2027q1", title: "دورة المطابقة — الربع الأول 2027", opensAt: "2026-12-01", closesAt: "2026-12-20", status: "ranking",
  traineeRanks: { t4: ["seat1", "seat2"], t5: ["seat2", "seat4"], t7: ["seat3"], t8: ["seat4", "seat2"], t9: ["seat1", "seat3"] },
  seatRanks: { seat1: ["t9", "t4"], seat2: ["t5", "t8", "t4"], seat3: ["t7", "t9"], seat4: ["t8", "t5"] },
}];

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
