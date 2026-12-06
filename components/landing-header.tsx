"use client";
import Link from "next/link";
import { Wordmark } from "@/components/ui";
import { RevealRoot, useScrolled } from "@/components/motion";

const LINKS = [
  { href: "#how", label: "كيف يعمل" },
  { href: "#who", label: "لمن" },
  { href: "#sources", label: "الجهات المرتبطة" },
];

export function LandingHeader() {
  const scrolled = useScrolled();
  return (
    <header className={`sticky top-0 z-30 border-b bg-surface/85 backdrop-blur-md transition-[box-shadow,border-color] duration-300 ${scrolled ? "border-line shadow-[0_6px_20px_-12px_rgb(14_21_18/0.18)]" : "border-transparent"}`}>
      <RevealRoot />
      <div className="gutter flex h-16 items-center justify-between gap-4">
        <Wordmark />
        <nav aria-label="أقسام الصفحة" className="hidden items-center gap-1 text-[15px] font-semibold text-ink-2 md:flex">
          {LINKS.map((l) => <a key={l.href} href={l.href} className="rounded-ui px-3 py-1.5 transition-colors hover:bg-line-soft/70 hover:text-ink">{l.label}</a>)}
        </nav>
        <Link href="/login" className="btn btn-secondary">الدخول</Link>
      </div>
    </header>
  );
}
