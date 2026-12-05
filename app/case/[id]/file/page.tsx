import { Suspense } from "react";
import type { Metadata } from "next";
import { CaseFileOutput } from "@/components/outputs/case-file";
import { PublicHeader } from "@/components/outputs/public-header";
import { Skeleton } from "@/components/ui";
import "./print.css";

export const metadata: Metadata = { title: "ملف الوقائع", robots: { index: false, follow: false } };

export default function FilePage() {
  return (
    <>
      <PublicHeader />
      <main className="page-gutter dossier-page max-w-6xl py-8">
        <Suspense fallback={<Skeleton label="جارٍ إعداد ملف الوقائع" />}>
          <CaseFileOutput />
        </Suspense>
      </main>
    </>
  );
}
