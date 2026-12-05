import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicHeader } from "@/components/outputs/public-header";
import { VerifyForm } from "@/components/outputs/verify-form";
import { Clause, Icon, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "التحقق من ملف" };

export default function VerifyPage() {
  return (
    <>
      <PublicHeader current="verify" />
      <main className="page-gutter max-w-3xl py-12">
        <p className="font-medium text-ink-2">التحقق المحلي</p>
        <h1 className="display mt-1 text-[clamp(2.4rem,5vw,3.4rem)] text-diwan">التحقق من ملف الوقائع</h1>
        <p className="mt-3 flex items-start gap-2 text-ink-2"><Icon name="shield" />تُجرى المقارنة على جهازك. تبقى الملفات على جهازك، ولا يُرفع شيء.</p>
        <ol className="mt-6 grid gap-1 border-y border-rule py-3 text-sm text-ink-2 sm:grid-cols-3 sm:gap-4">
          <li><Clause index={1} as="h3" className="!text-base">البصمة المحفوظة</Clause>من رابط التحقق المطبوع مع الملف.</li>
          <li><Clause index={2} as="h3" className="!text-base">نسخة البيانات</Clause>ملف JSON الذي نزّلته من ملف الوقائع.</li>
          <li><Clause index={3} as="h3" className="!text-base">المطابقة</Clause>يُحسب SHA-256 على جهازك ويُقارن.</li>
        </ol>
        <Suspense fallback={<Skeleton label="جارٍ تجهيز أداة التحقق" />}>
          <VerifyForm />
        </Suspense>
      </main>
    </>
  );
}
