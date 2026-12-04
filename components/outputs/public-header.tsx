import Link from "next/link";
import { Icon } from "@/components/ui";

export function PublicHeader({ current }: { current?: "verify" | "tests" | "vision" }) {
  return (
    <header className="no-print border-b border-rule">
      <div className="page-gutter flex min-h-[72px] flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
        <Link href="/" className="inline-flex min-h-11 items-center gap-3 rounded-control text-2xl font-bold text-green-ink">
          <span className="grid size-10 place-items-center rounded-control bg-green-ink text-white"><Icon name="file" /></span>
          إنصاف
        </Link>
        <nav aria-label="التنقّل الرئيسي" className="flex flex-wrap gap-x-5">
          <Link href="/verify" aria-current={current === "verify" ? "page" : undefined} className="inline-flex min-h-11 items-center font-medium text-green-ink underline-offset-4 hover:underline aria-[current=page]:underline">التحقق من ملف</Link>
          <Link href="/tests" aria-current={current === "tests" ? "page" : undefined} className="inline-flex min-h-11 items-center font-medium text-green-ink underline-offset-4 hover:underline aria-[current=page]:underline">السيناريوهات</Link>
        </nav>
      </div>
    </header>
  );
}
