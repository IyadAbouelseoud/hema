import type { LegalRef } from "@/lib/types";

// Content owner: M5. `verified: false` = wording must be re-checked against the official text before demo.
const UQN = "https://www.uqn.gov.sa/details?p=26765";
const HRSD = "https://www.hrsd.gov.sa/knowledge-centre/articles/311";

export const LEGAL_REFS: Record<string, LegalRef> = {
  "LPL-3":  { id: "LPL-3",  law: "نظام المحاماة", article: "م3(ج)", quoteAr: "خبرة سنتين (سنة لحامل الماجستير، ويُعفى حامل الدكتوراه) وتُحتسب سنوات التدريب المعتمدة", url: "https://nezams.com/?p=4920", verified: false },
  "REG-29": { id: "REG-29", law: "اللائحة التنفيذية لنظام المحاماة", article: "م29", quoteAr: "ينظم العلاقة بين المحامي والمتدرب عقد العمل وفق أحكام نظام العمل", url: UQN, verified: true },
  "REG-31": { id: "REG-31", law: "اللائحة التنفيذية لنظام المحاماة", article: "م31", quoteAr: "يقدّم المحامي طلب قيد المتدرب خلال خمسة أيام من التعاقد، ويُستكمل خلال ثلاثين يومًا", url: UQN, verified: true },
  "REG-32": { id: "REG-32", law: "اللائحة التنفيذية لنظام المحاماة", article: "م32", quoteAr: "يلتزم المتدرب بتنفيذ خطة التدريب المعتمدة", url: UQN, verified: true },
  "REG-34": { id: "REG-34", law: "اللائحة التنفيذية لنظام المحاماة", article: "م34", quoteAr: "يلتزم المحامي بالإشراف على المتدرب وتأهيله ونقل المعرفة وفق خطة تدريب عملية ونظرية", url: UQN, verified: true },
  "LL-92":  { id: "LL-92",  law: "نظام العمل", article: "م92", quoteAr: "لا يجوز حسم أي مبلغ من أجر العامل لقاء حقوق خاصة دون موافقته الكتابية", url: HRSD, verified: false },
  "LL-93":  { id: "LL-93",  law: "نظام العمل", article: "م93", quoteAr: "لا يجوز أن يزيد مجموع ما يُحسم على نصف أجر العامل المستحق", url: HRSD, verified: false },
  "LL-94":  { id: "LL-94",  law: "نظام العمل", article: "م94", quoteAr: "للمحكمة إلزام صاحب العمل برد ما اقتُطع دون وجه حق مع غرامة لا تزيد على ضعفه", url: HRSD, verified: false },
  "LL-98":  { id: "LL-98",  law: "نظام العمل", article: "م98", quoteAr: "لا يجوز تشغيل العامل أكثر من ثماني ساعات يوميًا أو ثمانٍ وأربعين ساعة أسبوعيًا", url: HRSD, verified: false },
  "LL-107": { id: "LL-107", law: "نظام العمل", article: "م107", quoteAr: "يُدفع عن ساعات العمل الإضافية أجر إضافي يعادل أجر الساعة مضافًا إليه 50%", url: HRSD, verified: false },
  // v2 — added 2026-12-05 from research; M5 MUST verify the decision number and wording before demo.
  "MOJ-HRS": { id: "MOJ-HRS", law: "قرار وزير العدل (سبتمبر 2025) — تنظيم التدريب", article: "الحد الأدنى لساعات التدريب", quoteAr: "حد أدنى لساعات التدريب: ست ساعات يوميًا أو ثلاثون ساعة أسبوعيًا", url: "https://sabq.org/saudia/9327epuh62", verified: false },
};

export const LEGAL_DISCLAIMER_AR = "قد تنطبق — تحتاج مراجعة قانونية";
