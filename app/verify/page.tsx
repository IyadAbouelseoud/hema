import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicHeader } from "@/components/outputs/public-header";
import { VerifyForm } from "@/components/outputs/verify-form";
import { Icon, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "التحقق من ملف" };

export default function VerifyPage() {
  return (
    <>
      <PublicHeader current="verify" />
      <main className="page-gutter max-w-3xl py-12">
        <h1 className="text-4xl font-bold text-green-ink">التحقق من ملف الوقائع</h1>
        <p className="mt-3 flex items-start gap-2 text-ink-2"><Icon name="shield" />تُجرى المقارنة على جهازك. تبقى الملفات على جهازك.</p>
        <Suspense fallback={<Skeleton label="جارٍ تجهيز أداة التحقق" />}>
          <VerifyForm />
        </Suspense>
      </main>
    </>
  );
}
