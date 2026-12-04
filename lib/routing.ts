import type { Analysis, RouteId } from "@/lib/types";

export const ROUTES: Record<RouteId, { nameAr: string; whenAr: string }> = {
  HRSD:        { nameAr: "وزارة الموارد البشرية (بلاغ مخالفة أجور / توطين)", whenAr: "مخالفات الأجور والحسم والساعات" },
  LABOR_CLAIM: { nameAr: "مطالبة عمالية (م94 نظام العمل)", whenAr: "عند إرجاع مبالغ من الأجر" },
  MOJ_SBA:     { nameAr: "وزارة العدل / هيئة المحامين", whenAr: "خطة التدريب والإشراف والقيد" },
  PP_NAZAHA:   { nameAr: "النيابة العامة / نزاهة", whenAr: "فقط إذا أشار المتدرب إلى تزوير أو احتيال" },
  HRSD_AMICABLE: { nameAr: "التسوية الودية (وزارة الموارد البشرية)", whenAr: "تأخر الأجر أو نقصه أو عدم صرفه — المرحلة الأولى قبل المحكمة العمالية" },
  HRDF:        { nameAr: "صندوق تنمية الموارد البشرية «هدف»", whenAr: "إذا كان الأجر مدعومًا من «تمهير» أو برامج الدعم" },
};

export const NO_PROTECTION_NOTE_AR =
  "المنصة لا تمنح الحماية النظامية للمبلّغ؛ نظام حماية المبلغين يغطي الجرائم الجسيمة";

/** Unique suggested routes across findings. Nothing is ever sent automatically. */
export function suggestedRoutes(a: Analysis, traineeMarkedFraud = false, fundedBy?: "office" | "tamheer" | "hrdf_support"): RouteId[] {
  const set = new Set<RouteId>(a.findings.flatMap((f) => f.routeIds as RouteId[]));
  if (traineeMarkedFraud) set.add("PP_NAZAHA");
  if (fundedBy && fundedBy !== "office" && set.size) set.add("HRDF");
  return [...set];
}
