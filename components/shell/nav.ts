import type { LucideIcon } from "lucide-react";
import {
  Briefcase, Layers, ClipboardCheck, FileText, Home, Landmark, LayoutDashboard, ListChecks, ListTodo, MapPinned, Search,
  Shuffle, UserRound, Users, History, GraduationCap, Stamp, MessagesSquare, Bell, CalendarDays, Inbox,
} from "lucide-react";
import type { Role, TraineeStage } from "@/lib/domain/types";

export interface NavItem { href: string; label: string; icon: LucideIcon; ready: boolean; stages?: TraineeStage[]; short?: string; group: string }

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
    { href: "/trainee", group: "عملي", label: "الرئيسية", icon: Home, ready: true },
    { href: "/trainee/opportunities", group: "مسيرتي", label: "الفرص", icon: Briefcase, ready: true, stages: ["graduate"] },
    { href: "/trainee/readiness", group: "مسيرتي", label: "مسار الجاهزية", short: "الجاهزية", icon: GraduationCap, ready: true, stages: ["graduate"] },
    { href: "/trainee/plan", group: "عملي", label: "خطتي ومهامي", short: "خطتي", icon: ListTodo, ready: true, stages: ["training", "licensing", "licensed"] },
    { href: "/trainee/report", group: "عملي", label: "التقرير الشهري", short: "التقرير", icon: FileText, ready: true, stages: ["training"] },
    { href: "/trainee/calendar", group: "عملي", label: "جدول الجلسات", short: "الجلسات", icon: CalendarDays, ready: true, stages: ["training", "licensing"] },
    { href: "/trainee/messages", group: "عملي", label: "الرسائل", icon: MessagesSquare, ready: true, stages: ["training", "licensing"] },
    { href: "/trainee/requests", group: "الهيئة", label: "طلباتي للهيئة", short: "طلباتي", icon: Inbox, ready: true },
    { href: "/trainee/circulars", group: "الهيئة", label: "التعاميم", icon: Bell, ready: true },
    { href: "/trainee/licence", group: "مسيرتي", label: "الرخصة", icon: Landmark, ready: true },
    { href: "/trainee/profile", group: "مسيرتي", label: "سجلّي المهني", short: "سجلّي", icon: UserRound, ready: true },
  ],
  office: [
    { href: "/office", group: "المتابعة", label: "الرئيسية", icon: Home, ready: true },
    { href: "/office/trainees", group: "المتابعة", label: "المتدربون والتقارير", short: "المتدربون", icon: Users, ready: true },
    { href: "/office/tasks", group: "المتابعة", label: "المهام والخطة", short: "المهام", icon: ListTodo, ready: true },
    { href: "/office/calendar", group: "المتابعة", label: "جدول الجلسات", short: "الجلسات", icon: CalendarDays, ready: true },
    { href: "/office/messages", group: "المتابعة", label: "الرسائل", icon: MessagesSquare, ready: true },
    { href: "/office/seats", group: "التوظيف", label: "المقاعد والمطابقة", short: "المقاعد", icon: ListChecks, ready: true },
    { href: "/office/registry", group: "التوظيف", label: "البحث في السجل", short: "السجل", icon: Search, ready: true },
    { href: "/office/requests", group: "الهيئة", label: "طلبات المكتب", short: "الطلبات", icon: Inbox, ready: true },
    { href: "/office/circulars", group: "الهيئة", label: "التعاميم", icon: Bell, ready: true },
  ],
  authority: [
    { href: "/authority", group: "المتابعة اليومية", label: "نظرة عامة", short: "الرئيسية", icon: LayoutDashboard, ready: true },
    { href: "/authority/reports", group: "المتابعة اليومية", label: "التقارير والتحقق", short: "التقارير", icon: ClipboardCheck, ready: true },
    { href: "/authority/escalations", group: "المتابعة اليومية", label: "المتابعة والتفتيش", short: "المتابعة", icon: MapPinned, ready: true },
    { href: "/authority/messages", group: "المتابعة اليومية", label: "المراسلات", icon: MessagesSquare, ready: true },
    { href: "/authority/requests", group: "المتابعة اليومية", label: "الطلبات الواردة", short: "الطلبات", icon: Inbox, ready: true },
    { href: "/authority/match", group: "تنظيم التدريب", label: "المقاعد والطاقة", short: "المقاعد", icon: Shuffle, ready: true },
    { href: "/authority/coverage", group: "تنظيم التدريب", label: "التأسيس الشامل", short: "التأسيس", icon: Layers, ready: true },
    { href: "/authority/licences", group: "تنظيم التدريب", label: "طلبات الرخصة", short: "الرخص", icon: Stamp, ready: true },
    { href: "/authority/circulars", group: "تنظيم التدريب", label: "التعاميم", icon: Bell, ready: true },
  ],
  inspector: [
    { href: "/inspector", group: "الزيارات", label: "زياراتي", icon: MapPinned, ready: true },
    { href: "/inspector/history", group: "الزيارات", label: "الزيارات السابقة", icon: History, ready: true },
  ],
};

export const isReady = (href: string) => Object.values(NAV).flat().some((i) => i.href === href && i.ready);
