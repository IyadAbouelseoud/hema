"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Clause, DocketHeader, Icon, Sheet, SimBadge, Wordmark } from "@/components/ui";
import { useJourneyReady } from "@/components/journey/shell";
import { useCaseStore } from "@/lib/store";
import { usePlatformStore } from "@/lib/platform-store";
import type { Role } from "@/lib/types";

const roles: { role: Role; label: string; href: string }[] = [
  { role: "trainee", label: "متدرب", href: "/today" },
  { role: "supervisor", label: "مشرف", href: "/supervisor" },
  { role: "inspector", label: "مفتش", href: "/admin" },
  { role: "admin", label: "إدارة المنصة", href: "/admin" },
];

export default function LoginPage() {
  const router = useRouter();
  const ready = useJourneyReady();

  function enter(role: Role, href: string) {
    const platform = usePlatformStore.getState();
    platform.setRole(role);
    if (role === "trainee") useCaseStore.getState().setActiveCase("sara-demo");
    const inspection = role === "inspector" ? platform.inspections.findLast((i) => !i.outcome) : undefined;
    router.push(inspection ? `/admin/inspections/${inspection.id}` : href);
  }

  return (
    <main className="page-gutter mx-auto grid max-w-3xl gap-6 py-8 sm:py-12">
      <Link href="/" className="inline-flex min-h-11 w-fit items-center" aria-label="إنصاف — الصفحة الرئيسية"><Wordmark /></Link>
      <DocketHeader items={[{ label: "الخدمة", value: "الدخول التجريبي" }, { label: "البيانات", value: "نموذج افتراضي" }]} />
      <div>
        <h1 className="display mb-3 text-[3rem]">محاكاة نفاذ</h1>
        <SimBadge body="سدايا" />
      </div>
      <Sheet className="grid gap-4">
        <div className="flex flex-wrap items-center gap-4 border-b border-rule pb-4">
          <Icon name="shield" className="size-8 text-diwan" />
          <div dir="ltr" className="flex gap-1.5" role="img" aria-label="رمز العرض 27">
            {["2", "7"].map((digit) => <bdi dir="ltr" key={digit} aria-hidden="true"
              className="grid size-12 place-items-center border border-rule bg-paper font-mono text-2xl text-diwan">{digit}</bdi>)}
          </div>
          <p className="text-ink-2">رمز عرض ثابت. اختر دورك لتجربة الخدمة.</p>
        </div>
        <Clause index={1}>اختر دورك</Clause>
        <div className="grid gap-2 sm:grid-cols-2">
          {roles.map(({ role, label, href }) => <Button key={role} disabled={!ready} variant={role === "trainee" ? "primary" : "secondary"}
            onClick={() => enter(role, href)}>{label}<Icon name="arrow" className="size-4" /></Button>)}
        </div>
      </Sheet>
    </main>
  );
}
