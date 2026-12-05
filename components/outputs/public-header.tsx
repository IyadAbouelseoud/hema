import Link from "next/link";
import { Wordmark } from "@/components/ui";

const NAV = [
  { href: "/verify", key: "verify", label: "التحقق من ملف" },
  { href: "/tests", key: "tests", label: "السيناريوهات" },
  { href: "/vision", key: "vision", label: "رؤية مستقبلية" },
] as const;

export function PublicHeader({ current }: { current?: "verify" | "tests" | "vision" }) {
  return (
    <header className="no-print border-b border-ink">
      <div className="page-gutter flex min-h-[76px] flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
        <Link href="/" aria-label="إنصاف — الصفحة الرئيسية" className="inline-flex min-h-11 items-center rounded-control">
          <Wordmark />
        </Link>
        <nav aria-label="التنقّل الرئيسي" className="flex flex-wrap gap-x-6">
          {NAV.map(({ href, key, label }) => (
            <Link
              key={key}
              href={href}
              aria-current={current === key ? "page" : undefined}
              className="inline-flex min-h-11 items-center border-b-2 border-transparent font-medium text-ink transition-colors duration-[120ms] hover:border-rule aria-[current=page]:border-diwan aria-[current=page]:text-diwan"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
