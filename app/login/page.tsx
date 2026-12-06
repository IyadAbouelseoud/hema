import type { Metadata } from "next";
import { Suspense } from "react";
import { LandingHeader } from "@/components/landing-header";
import { AccountChooser } from "./chooser";

export const metadata: Metadata = { title: "الدخول" };

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-bg">
      <LandingHeader />
      <main className="gutter grid place-items-center pb-16 pt-10">
        <div className="w-full max-w-md">
          <h1 className="text-[22px] font-bold">تسجيل الدخول</h1>
          <Suspense><AccountChooser /></Suspense>
        </div>
      </main>
    </div>
  );
}
