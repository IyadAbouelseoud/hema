"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ChevronLeft, ShieldCheck } from "lucide-react";
import { ACCOUNTS } from "@/lib/data/seed";
import { PORTAL_HOME, useSession } from "@/lib/session";
import { PORTAL_NAME, PORTAL_RULE } from "@/components/shell/nav";

export function AccountChooser() {
  const [step, setStep] = useState<"nafath" | "choose">("nafath");
  const signIn = useSession((s) => s.signIn);
  const router = useRouter();
  const next = useSearchParams().get("next");

  if (step === "nafath") {
    return (
      <div className="card mt-6 p-6">
        <div className="flex items-center gap-3">
          <ShieldCheck size={28} className="text-primary" aria-hidden="true" />
          <div>
            <p className="font-bold">النفاذ الوطني الموحد</p>
            <p className="text-[14px] text-ink-2">تحقّق من هويتك عبر تطبيق نفاذ.</p>
          </div>
        </div>
        <button type="button" className="btn btn-primary mt-6 w-full" onClick={() => setStep("choose")}>الدخول عبر النفاذ الوطني</button>
        <p className="mt-4 text-[13px] text-ink-3">بالدخول، توافق على مشاركة الحد الأدنى من بياناتك مع الجهات المرتبطة برحلة الرخصة.</p>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <p className="mb-3 font-semibold">اختر الحساب الذي تريد الدخول به</p>
      <ul className="flex flex-col gap-3">
        {ACCOUNTS.map((a) => (
          <li key={a.id}>
            <button type="button" className="card flex w-full items-stretch overflow-hidden text-start hover:border-primary"
              onClick={() => {
                signIn(a.id);
                const home = PORTAL_HOME[a.role];
                router.push(next && next.startsWith(home) ? next : home);
              }}>
              <span className={`w-1.5 shrink-0 ${PORTAL_RULE[a.role]}`} aria-hidden="true" />
              <span className="flex flex-1 items-center justify-between gap-3 p-4">
                <span>
                  <span className="block text-[13px] font-semibold text-ink-3">{PORTAL_NAME[a.role]}</span>
                  <span className="block text-[17px] font-bold">{a.name}</span>
                  <span className="block text-[14px] text-ink-2">{a.title} · {a.orgName}</span>
                </span>
                <ChevronLeft size={20} className="text-ink-3" aria-hidden="true" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
