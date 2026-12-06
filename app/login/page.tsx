import type { Metadata } from "next";
import { Suspense } from "react";
import { Wordmark } from "@/components/ui";
import { AccountChooser } from "./chooser";

export const metadata: Metadata = { title: "الدخول" };

export default function LoginPage() {
  return (
    <div className="min-h-screen">
      <div className="h-1 bg-primary" />
      <div className="gutter flex h-16 items-center"><Wordmark /></div>
      <main className="gutter page-enter grid place-items-center pb-16 pt-6">
        <div className="w-full max-w-md">
          <h1 className="text-[26px] font-bold">الدخول إلى بُنيان</h1>
          <p className="mt-1 text-ink-2">حساب واحد لكل خدماتك في رحلة التدريب والرخصة.</p>
          <Suspense><AccountChooser /></Suspense>
        </div>
      </main>
    </div>
  );
}
