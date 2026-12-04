import type { RightsTip } from "@/lib/types";

// Daily rights reminders «تذكير اليوم» (blueprint-v2 §4.4). Content owner: M5 — every text needs M5 approval before demo.
// Shown one per day (rotates by date), opt-in, dismissible. Empowerment framing; never fear or blame.
export const RIGHTS_TIPS: RightsTip[] = [
  { id: "tip-contract", textAr: "علاقتك بالمكتب عقد عمل يحكمه نظام العمل. اطلب نسخة مكتوبة من عقدك واحتفظ بها.", legalRefId: "REG-29", actionAr: "أضف عقدك للملف", href: "/case/sara-demo" },
  { id: "tip-deduction", textAr: "لا يُحسم من أجرك مبلغ لحقوق خاصة دون موافقتك الكتابية.", legalRefId: "LL-92", actionAr: "سجّل أي طلب إرجاع", href: "/case/sara-demo" },
  { id: "tip-half", textAr: "مجموع ما يُحسم من أجرك لا يزيد على نصفه.", legalRefId: "LL-93" },
  { id: "tip-register", textAr: "يجب أن يقدّم المكتب طلب قيدك متدربًا خلال خمسة أيام من التعاقد.", legalRefId: "REG-31" },
  { id: "tip-plan", textAr: "من حقك خطة تدريب واضحة وإشراف فعلي. كل مهمة خارج الخطة تُسجَّل.", legalRefId: "REG-34", actionAr: "سجّل تقرير اليوم", href: "/case/sara-demo" },
  { id: "tip-hours", textAr: "ساعات العمل لا تتجاوز ٤٨ ساعة أسبوعيًا، وللإضافي أجر إضافي.", legalRefId: "LL-98" },
  { id: "tip-min-hours", textAr: "التدريب الحقيقي يحميك أنت: سجّل حضورك وتقريرك كل يوم ليُحتسب تدريبك كاملًا.", legalRefId: "MOJ-HRS" },
  { id: "tip-silence", textAr: "السكوت لا يعني الموافقة. إن تأخر أجرك أو نقص فأخبرنا في إقرار الراتب.", actionAr: "إقرار الراتب", href: "/case/sara-demo" },
  { id: "tip-nothing-sent", textAr: "لا يُرسل شيء لأي جهة دون قرارك. ملفك ملكك.", },
];

/** Deterministic tip of the day (UI passes today's date; no Date.now() here). */
export const tipFor = (isoDate: string): RightsTip => {
  const n = [...isoDate.slice(0, 10)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return RIGHTS_TIPS[n % RIGHTS_TIPS.length];
};
