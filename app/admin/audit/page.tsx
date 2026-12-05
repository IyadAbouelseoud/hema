"use client";
import { useState } from "react";
import type { AuditEntry } from "@/lib/types";
import { Button, Clause, DualDate, Icon, LedgerTable, NumberValue, SealStamp } from "@/components/ui";
import { actionAr, fmtDateTime, shortHash, useNow, ROLE_AR } from "@/components/console/data";
import { ConsoleTitle } from "@/components/console/shell";
import { CHAIN_NOTE_AR, verifyChain } from "@/lib/crypto/chain";
import { usePlatformStore } from "@/lib/platform-store";

// Owner: M5-console. Audit chain (blueprint-v2 §8). Verify recomputes every hash (and payload) in the browser.
// «محاكاة تلاعب» edits ONE past entry in a copy held in memory; the stored chain is never touched.
// (M4's tamperDemo is not on main yet → local in-memory edit; REQUEST in HANDOFF.)

type Check = { ok: boolean; brokenAt: number | null; count: number } | null;

export default function AuditPage() {
  const now = useNow();
  const audit = usePlatformStore((s) => s.audit);
  const payloads = usePlatformStore((s) => s.auditPayloads);
  const [tampered, setTampered] = useState<AuditEntry[] | null>(null);
  const [check, setCheck] = useState<Check>(null);
  const [busy, setBusy] = useState(false);
  const shown = tampered ?? audit;
  const target = Math.max(1, Math.floor(audit.length / 2));

  const verify = async () => {
    setBusy(true);
    const r = await verifyChain(shown, tampered ? undefined : payloads);
    setCheck({ ...r, count: shown.length });
    setBusy(false);
  };
  const tamper = () => {
    setTampered(audit.map((e, i) => (i === target ? { ...e, actor: "شخص آخر (تعديل لاحق)", at: new Date(new Date(e.at).getTime() - 3_600_000).toISOString() } : e)));
    setCheck(null);
  };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ entries: audit, payloads, head: audit.at(-1)?.hash }, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "insaf-audit-chain.json" });
    a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <ConsoleTitle
        docket={[{ label: "السجل", value: "المتسلسل" }, { label: "التاريخ", value: <DualDate date={now} /> }, { label: "القيود", value: <NumberValue value={audit.length} /> }, { label: "الرأس", value: audit.at(-1) ? shortHash(audit.at(-1)!.hash) : "—", mono: true }]}
        title="السجل المتسلسل"
        lede={CHAIN_NOTE_AR} />

      <div className="mb-6 flex flex-wrap items-start gap-3">
        <Button onClick={verify} disabled={busy || !shown.length}>{busy ? "جارٍ التحقق…" : "تحقق من السلسلة"}</Button>
        {tampered
          ? <Button variant="secondary" onClick={() => { setTampered(null); setCheck(null); }}>إلغاء المحاكاة</Button>
          : <Button variant="secondary" onClick={tamper} disabled={audit.length < 2}>محاكاة تلاعب</Button>}
        <Button variant="text" onClick={exportJson} disabled={!audit.length}>صدّر السجل للتحقق في صفحة «التحقق»</Button>
      </div>

      {tampered && <p className="mb-4 flex items-center gap-2 text-zone-yellow"><Icon name="info" />محاكاة: عُدّل القيد <bdi dir="ltr" className="font-mono">{target}</bdi> في نسخة بالذاكرة فقط (الفاعل والوقت). السجل المحفوظ لم يتغير.</p>}

      <div aria-live="polite" className="mb-6">
        {check?.ok && (
          <div className="flex flex-wrap items-center gap-4">
            <SealStamp label="سليمة" ring="إنصاف · سلسلة غير معدّلة · إنصاف · سلسلة غير معدّلة ·" />
            <p className="max-w-md">السلسلة سليمة: أُعيد حساب <NumberValue value={check.count} /> بصمة{tampered ? "" : " مع محتوى كل قيد"} وكلها مطابقة.</p>
          </div>
        )}
        {check && !check.ok && (
          <p className="border border-zone-red bg-sheet p-3 text-zone-red">
            <Icon name="alert" className="me-1 inline" />انكسرت السلسلة عند القيد <bdi dir="ltr" className="font-mono">{check.brokenAt}</bdi>. كل القيود بعده لم تعد موثوقة كما سُجّلت.
          </p>
        )}
      </div>

      <Clause index={1} className="mb-3">القيود</Clause>
      <LedgerTable caption="قيود السجل المتسلسل">
        <thead><tr><th scope="col">#</th><th scope="col">الوقت</th><th scope="col">الفاعل</th><th scope="col">الإجراء</th><th scope="col">المرجع</th><th scope="col">البصمة السابقة</th><th scope="col">البصمة</th></tr></thead>
        <tbody>
          {[...shown].reverse().map((e) => {
            const broken = check && !check.ok && check.brokenAt === e.seq;
            return (
              <tr key={e.seq} className={broken ? "font-semibold text-zone-red outline outline-2 -outline-offset-2 outline-zone-red" : ""}>
                <td><bdi dir="ltr" className="font-mono">{e.seq}</bdi>{broken && <span className="sr-only"> (القيد المكسور)</span>}</td>
                <td className="whitespace-nowrap">{fmtDateTime(e.at)}</td>
                <td>{e.actor}<div className="text-xs text-ink-2">{ROLE_AR[e.role]}</div></td>
                <td>{actionAr(e.action)}</td>
                <td><bdi dir="ltr" className="font-mono text-xs">{e.refId}</bdi></td>
                <td><bdi dir="ltr" className="font-mono text-xs">{shortHash(e.prevHash)}</bdi></td>
                <td><bdi dir="ltr" className="font-mono text-xs">{shortHash(e.hash)}</bdi></td>
              </tr>
            );
          })}
        </tbody>
      </LedgerTable>
    </>
  );
}
