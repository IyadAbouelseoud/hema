import type { LucideIcon } from "lucide-react";
import {
  Briefcase, Layers, ClipboardCheck, FileText, Home, Landmark, LayoutDashboard, ListChecks, ListTodo, MapPinned, Search,
  Shuffle, UserRound, Users, History, GraduationCap, Stamp, Bell, CalendarDays, MessagesSquare,
} from "lucide-react";
import type { Role, TraineeStage } from "@/lib/domain/types";

export interface NavItem { href: string; label: string; icon: LucideIcon; ready: boolean; stages?: TraineeStage[]; short?: string }

export const PORTAL_NAME: Record<Role, string> = {
  trainee: "بوابة المتدرب", office: "بوابة المكتب", authority: "بوابة الهيئة", inspector: "بوابة المفتش",
};

/** Colour of the top rule that tells the user which portal they are in (ux-design-plan Part C.2). */
export const PORTAL_RULE: Record<Role, string> = {
  trainee: "bg-primary", office: "bg-ink", authority: "bg-brick", inspector: "bg-info",
};

/**
 * Five destinations per portal stage (the authority has six; the tab bar uses `short`). `ready: false` hides an item until its page ships:
 * flip it to true in the same PR that adds the page.
 */
export const NAV: Record<Role, NavItem[]> = {
  trainee: [
    { href: "/trainee", label: "الرئيسية", icon: Home, ready: true },
    { href: "/trainee/opportunities", label: "الفرص", icon: Briefcase, ready: true, stages: ["graduate"] },
    { href: "/trainee/readiness", label: "مسار الجاهزية", short: "الجاهزية", icon: GraduationCap, ready: true, stages: ["graduate"] },
    { href: "/trainee/plan", label: "خطتي ومهامي", short: "خطتي", icon: ListTodo, ready: true, stages: ["training", "licensing", "licensed"] },
    { href: "/trainee/report", label: "التقرير الشهري", short: "التقرير", icon: FileText, ready: true, stages: ["training"] },
    { href: "/trainee/licence", label: "الرخصة", icon: Landmark, ready: true },
    { href: "/trainee/profile", label: "سجلّي المهني", short: "سجلّي", icon: UserRound, ready: true },
  ],
  office: [
    { href: "/office", label: "الرئيسية", icon: Home, ready: true },
    { href: "/office/trainees", label: "المتدربون والتقارير", short: "المتدربون", icon: Users, ready: true },
    { href: "/office/tasks", label: "المهام والخطة", short: "المهام", icon: ListTodo, ready: true },
    { href: "/office/seats", label: "المقاعد والمطابقة", short: "المقاعد", icon: ListChecks, ready: true },
    { href: "/office/registry", label: "البحث في السجل", short: "السجل", icon: Search, ready: true },
  ],
  authority: [
    { href: "/authority", label: "نظرة عامة", short: "الرئيسية", icon: LayoutDashboard, ready: true },
    { href: "/authority/reports", label: "التقارير والتحقق", short: "التقارير", icon: ClipboardCheck, ready: true },
    { href: "/authority/escalations", label: "المتابعة والتفتيش", short: "المتابعة", icon: MapPinned, ready: true },
    { href: "/authority/match", label: "المقاعد والطاقة", short: "المقاعد", icon: Shuffle, ready: true },
    { href: "/authority/coverage", label: "التأسيس الشامل", short: "التأسيس", icon: Layers, ready: true },
    { href: "/authority/licences", label: "طلبات الرخصة", short: "الرخص", icon: Stamp, ready: true },
  ],
  inspector: [
    { href: "/inspector", label: "زيارات اليوم", icon: MapPinned, ready: true },
    { href: "/inspector/history", label: "الزيارات السابقة", icon: History, ready: true },
  ],
};

export const isReady = (href: string) => Object.values(NAV).flat().some((i) => i.href === href && i.ready);

/** Utility destinations shown in the header and under «المركز» in the rail: calendar, circulars, requests. */
export const UTIL: Record<Role, NavItem[]> = {
  trainee: [
    { href: "/trainee/calendar", label: "جدول الجلسات", icon: CalendarDays, ready: true, stages: ["training", "licensing"] },
    { href: "/trainee/circulars", label: "التعاميم", icon: Bell, ready: true },
    { href: "/trainee/requests", label: "طلباتي للهيئة", icon: MessagesSquare, ready: true },
  ],
  office: [
    { href: "/office/calendar", label: "جدول الجلسات", icon: CalendarDays, ready: true },
    { href: "/office/circulars", label: "التعاميم", icon: Bell, ready: true },
    { href: "/office/requests", label: "طلبات المكتب", icon: MessagesSquare, ready: true },
  ],
  authority: [
    { href: "/authority/circulars", label: "التعاميم", icon: Bell, ready: true },
    { href: "/authority/requests", label: "الطلبات الواردة", icon: MessagesSquare, ready: true },
  ],
  inspector: [],
};
