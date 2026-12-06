import Link from "next/link";
import { Mark } from "@/components/ui";

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-deep text-white">
      <div className="gutter flex h-14 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 rounded-ui" aria-label="بُنيان: الرئيسية">
          <span className="grid size-8 place-items-center rounded-ui bg-white"><Mark size={22} /></span>
          <span className="text-[17px] font-bold">بُنيان</span>
        </Link>
        <nav aria-label="أقسام الصفحة" className="hidden items-center gap-1 text-[14px] font-semibold text-white/75 md:flex">
          <a href="#services" className="rounded-ui px-3 py-1.5 hover:bg-white/10 hover:text-white">الخدمات</a>
          <a href="#sources" className="rounded-ui px-3 py-1.5 hover:bg-white/10 hover:text-white">الجهات المرتبطة</a>
        </nav>
        <Link href="/login" className="btn btn-light btn-sm">تسجيل الدخول</Link>
      </div>
    </header>
  );
}
