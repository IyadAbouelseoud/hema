import type { LucideIcon } from "lucide-react";
import {
  Briefcase, Layers, ClipboardCheck, FileText, Home, Landmark, LayoutDashboard, ListChecks, MapPinned, Search,
  Shuffle, UserRound, Users, History,
} from "lucide-react";
import type { Role, TraineeStage } from "@/lib/domain/types";

export interface NavItem { href: string; label: string; icon: LucideIcon; ready: boolean; stages?: TraineeStage[] }

export const PORTAL_NAME: Record<Role, string> = {
  trainee: "بوابة المتدرب", office: "بوابة المكتب", authority: "بوابة الهيئة", inspector: "بوابة المفتش",
};

/** Colour of the top rule that tells the user which portal they are in (ux-design-plan Part C.2). */
export const PORTAL_RULE: Record<Role, string> = {
  trainee: "bg-primary", office: "bg-ink", authority: "bg-brick", inspector: "bg-info",
};

/**
 * Max five destinations per portal. `ready: false` hides an item until its page ships:
 * flip it to true in the same PR that adds the page.
 */
export const NAV: Record<Role, NavItem[]> = {
  trainee: [
    { href: "/trainee", label: "الرئيسية", icon: Home, ready: true },
    { href: "/trainee/opportunities", label: "الفرص", icon: Briefcase, ready: true },
    { href: "/trainee/report", label: "التقرير الشهري", icon: FileText, ready: true, stages: ["training", "licensing"] },
    { href: "/trainee/licence", label: "الرخصة", icon: Landmark, ready: true },
    { href: "/trainee/profile", label: "ملفي", icon: UserRound, ready: true },
  ],
  office: [
    { href: "/office", label: "الرئيسية", icon: Home, ready: true },
    { href: "/office/trainees", label: "المتدربون", icon: Users, ready: true },
    { href: "/office/registry", label: "البحث في السجل", icon: Search, ready: true },
    { href: "/office/seats", label: "المقاعد والخطط", icon: ListChecks, ready: true },
  ],
  authority: [
    { href: "/authority", label: "نظرة عامة", icon: LayoutDashboard, ready: true },
    { href: "/authority/reports", label: "التقارير والتحقق", icon: ClipboardCheck, ready: true },
    { href: "/authority/coverage", label: "التأسيس الشامل", icon: Layers, ready: true },
    { href: "/authority/escalations", label: "التصعيد والتفتيش", icon: MapPinned, ready: true },
    { href: "/authority/match", label: "المطابقة", icon: Shuffle, ready: true },
  ],
  inspector: [
    { href: "/inspector", label: "زيارات اليوم", icon: MapPinned, ready: true },
    { href: "/inspector/history", label: "الزيارات السابقة", icon: History, ready: true },
  ],
};

export const isReady = (href: string) => Object.values(NAV).flat().some((i) => i.href === href && i.ready);
