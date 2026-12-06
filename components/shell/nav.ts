import type { LucideIcon } from "lucide-react";
import {
  Briefcase, ClipboardCheck, FileText, Home, Landmark, LayoutDashboard, ListChecks, Lock, MapPinned, Search,
  Shuffle, UserRound, Users, History,
} from "lucide-react";
import type { Role } from "@/lib/domain/types";

export interface NavItem { href: string; label: string; icon: LucideIcon; ready: boolean }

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
    { href: "/trainee/opportunities", label: "الفرص", icon: Briefcase, ready: false },
    { href: "/trainee/report", label: "التقرير الشهري", icon: FileText, ready: false },
    { href: "/trainee/licence", label: "الرخصة", icon: Landmark, ready: false },
    { href: "/trainee/profile", label: "ملفي", icon: UserRound, ready: false },
  ],
  office: [
    { href: "/office", label: "الرئيسية", icon: Home, ready: true },
    { href: "/office/trainees", label: "المتدربون", icon: Users, ready: false },
    { href: "/office/registry", label: "البحث في السجل", icon: Search, ready: false },
    { href: "/office/seats", label: "المقاعد والخطط", icon: ListChecks, ready: false },
  ],
  authority: [
    { href: "/authority", label: "نظرة عامة", icon: LayoutDashboard, ready: true },
    { href: "/authority/reports", label: "التقارير والتحقق", icon: ClipboardCheck, ready: false },
    { href: "/authority/escalations", label: "التصعيد والتفتيش", icon: MapPinned, ready: false },
    { href: "/authority/confidential", label: "البلاغات السرية", icon: Lock, ready: false },
    { href: "/authority/match", label: "المطابقة", icon: Shuffle, ready: false },
  ],
  inspector: [
    { href: "/inspector", label: "زيارات اليوم", icon: MapPinned, ready: true },
    { href: "/inspector/history", label: "الزيارات السابقة", icon: History, ready: false },
  ],
};

export const isReady = (href: string) => Object.values(NAV).flat().some((i) => i.href === href && i.ready);
