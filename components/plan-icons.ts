import { BookOpen, Gavel, Mic, PenLine, Scale, type LucideIcon } from "lucide-react";
import type { PlanCategory } from "@/lib/domain/types";
import type { Tone } from "@/components/ui";

/** One icon and hue per plan category, the same in every portal. */
export const CATEGORY: Record<PlanCategory, { icon: LucideIcon; tone: Tone | "gold"; label: string }> = {
  sessions: { icon: Gavel, tone: "primary", label: "جلسات" },
  pleading: { icon: Mic, tone: "brick", label: "مرافعة" },
  drafting: { icon: PenLine, tone: "info", label: "صياغة" },
  study: { icon: BookOpen, tone: "gold", label: "دراسة" },
  ethics: { icon: Scale, tone: "neutral", label: "أخلاقيات" },
};
