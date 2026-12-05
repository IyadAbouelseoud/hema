"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Button, Field, Icon, SealStamp, Sheet, Skeleton } from "@/components/ui";
import { CHAIN_NOTE_AR } from "@/lib/crypto/chain";
import { FINGERPRINT_NOTE_AR } from "@/lib/crypto/hash";
import { HEX_SHA256, readDossier, readJson, verifyAuditExport, verifyDossier } from "./verification";

type Mode = "file" | "chain";
const modes = { file: "بصمة الملف", chain: "السجل المتسلسل" } as const;
type Result = { ok: boolean; title: string; detail?: ReactNode; hash?: string };
type Outcome = { result: Result } | { field: "reference" | "file" | "copy"; error: string };

export function VerifyForm() {
  const search = useSearchParams();
  const [mode, setMode] = useState<Mode>("file");
  const fileTab = useRef<HTMLButtonElement>(null);
  const chainTab = useRef<HTMLButtonElement>(null);

  function switchWithKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? "file" : event.key === "End" ? "chain" : mode === "file" ? "chain" : "file";
    setMode(next);
    (next === "file" ? fileTab : chainTab).current?.focus();
  }

  return (
    <Sheet aria-label="أداة التحقق" className="mt-6">
      <div role="tablist" aria-label="نوع التحقق" className="mb-5 flex gap-4 border-b border-rule">
        {(["file", "chain"] as const).map((tab) => (
          <button key={tab} ref={tab === "file" ? fileTab : chainTab} type="button" role="tab" id={`verify-tab-${tab}`}
            aria-selected={mode === tab} aria-controls={`verify-panel-${tab}`} tabIndex={mode === tab ? 0 : -1}
            onClick={() => setMode(tab)} onKeyDown={switchWithKey}
            className={`min-h-11 cursor-pointer border-b-2 px-2 pb-2 font-medium ${mode === tab ? "border-green-ink text-green-ink" : "border-transparent text-ink-2"}`}>{modes[tab]}</button>
        ))}
      </div>
      {(["file", "chain"] as const).map((tab) => (
        <div key={tab} role="tabpanel" id={`verify-panel-${tab}`} aria-labelledby={`verify-tab-${tab}`} hidden={mode !== tab}>
          {mode === tab && <VerificationFields key={search.get("h")} mode={tab} reference={search.get("h") ?? ""} />}
        </div>
      ))}
    </Sheet>
  );
}

function VerificationFields({ mode, reference }: { mode: Mode; reference: string }) {
  const [savedHash, setSavedHash] = useState(reference);
  const [copyHash, setCopyHash] = useState("");
  const [outcome, setOutcome] = useState<Outcome>();
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const referenceInput = useRef<HTMLInputElement>(null);
  const copyInput = useRef<HTMLInputElement>(null);
  const isChain = mode === "chain";

  useEffect(() => {
    if (busy || !outcome || !("field" in outcome)) return;
    ({ file: fileInput, reference: referenceInput, copy: copyInput }[outcome.field]).current?.focus();
  }, [busy, outcome]);

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setOutcome(undefined);
    setBusy(true);

    try {
      const file = fileInput.current?.files?.[0];
      const expected = savedHash.trim().toLowerCase();
      const copy = copyHash.trim().toLowerCase();
      let next: Outcome;
      if (isChain) {
        const audit = file && await verifyAuditExport(await readJson(file));
        next = !audit ? { field: "file", error: "اختر ملف السجل المتسلسل المصدّر بصيغة JSON وفيه قيد واحد على الأقل." }
          : audit.state === "intact" ? { result: { ok: true, title: "السجل سليم ✓", hash: audit.head } }
          : audit.state === "broken" ? { result: { ok: false, title: "انقطع تسلسل السجل ✗", detail: <>أول قيد تعذّر التحقق منه <bdi dir="ltr" className="font-mono">seq {audit.seq}</bdi>.</> } }
          : { result: { ok: false, title: "بصمة آخر قيد غير مطابقة ✗", detail: "راجع أن السجل يحتوي كل القيود المصدّرة.", hash: audit.head } };
      } else if (expected && !HEX_SHA256.test(expected)) {
        next = { field: "reference", error: "ألصق بصمة الملف كاملة كما تظهر بجانب رمز التحقق." };
      } else if (file) {
        const dossier = readDossier(await readJson(file));
        const trustedHash = expected || dossier?.savedHash || "";
        if (!dossier) {
          next = { field: "file", error: "اختر نسخة بيانات صادرة من صفحة ملف الوقائع." };
        } else if (!HEX_SHA256.test(trustedHash)) {
          next = { field: "reference", error: "ألصق البصمة المحفوظة أو افتح رابط التحقق المطبوع مع الملف." };
        } else {
          const { matches, actual } = await verifyDossier(dossier.payload, trustedHash);
          next = { result: matches ? { ok: true, title: "مطابق ✓", hash: actual }
            : { ok: false, title: "غير مطابق ✗ — تم تعديل الملف بعد إنشائه", detail: "تأكّد من استخدام البصمة المحفوظة لهذا الملف.", hash: actual } };
        }
      } else if (!copy) {
        next = { field: "file", error: "اختر نسخة البيانات أو ألصق بصمة النسخة للمقارنة." };
      } else if (!HEX_SHA256.test(copy)) {
        next = { field: "copy", error: "ألصق بصمة النسخة كاملة." };
      } else if (!expected) {
        next = { field: "reference", error: "أضف البصمة المحفوظة لمقارنتها ببصمة النسخة." };
      } else {
        const matches = expected === copy;
        next = { result: { ok: matches, title: matches ? "البصمتان متطابقتان ✓" : "البصمتان مختلفتان ✗", detail: "اختر نسخة البيانات للتحقق من محتواها.", hash: copy } };
      }
      setOutcome(next);
    } catch {
      setOutcome({ field: "file", error: "تعذّرت قراءة الملف أو حساب بصمته. اختر ملف JSON صالحًا أو أعد فتح الصفحة باتصال آمن." });
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (field: "reference" | "file" | "copy") => outcome && "field" in outcome && outcome.field === field ? outcome.error : undefined;
  const result = outcome && "result" in outcome ? outcome.result : undefined;

  return (
    <form className="grid gap-4" onSubmit={run} aria-busy={busy}>
      {!isChain && (
        <Field id="saved-hash" label="البصمة المحفوظة" hint="استخدم رابط التحقق بجانب الرمز أو ألصق البصمة. يمكن أيضًا استخدام البصمة الموجودة في ملف التصدير." error={fieldError("reference")}>
          {(attributes) => <input {...attributes} ref={referenceInput} disabled={busy} className="field-input font-mono" value={savedHash} dir="ltr" spellCheck={false} onChange={(event) => { setSavedHash(event.target.value); setOutcome(undefined); }} />}
        </Field>
      )}
      <Field id={`verify-${mode}-file`} label={isChain ? "ملف السجل المتسلسل (JSON)" : "نسخة بيانات الوقائع (JSON)"}
        hint={isChain ? "اختر السجل المتسلسل الذي صدّرته." : "اختر النسخة التي نزّلتها من ملف الوقائع."} error={fieldError("file")}>
        {(attributes) => <input {...attributes} ref={fileInput} disabled={busy}
          type="file" accept=".json,application/json" onChange={() => setOutcome(undefined)}
          className="field-input text-sm file:me-3 file:cursor-pointer file:rounded-control file:border-0 file:bg-green-wash file:px-3 file:py-1 file:font-medium file:text-green-ink" />}
      </Field>
      {!isChain && (
        <Field id="copy-hash" label="بصمة النسخة للمقارنة" hint="استخدم هذا الحقل عند مقارنة بصمتين دون ملف." error={fieldError("copy")}>
          {(attributes) => <input {...attributes} ref={copyInput} disabled={busy} className="field-input font-mono"
            value={copyHash} dir="ltr" spellCheck={false} onChange={(event) => { setCopyHash(event.target.value); setOutcome(undefined); }} />}
        </Field>
      )}
      <div><Button type="submit" disabled={busy}>{isChain ? "تحقّق من السجل" : "تحقّق من البصمة"}</Button></div>
      {busy && <Skeleton label="جارٍ التحقق" rows={1} />}
      <div role="status">
        {result && (result.ok ? <MatchResult result={result} /> : (
          <div className="flex items-start gap-3 border border-zone-red border-s-4 bg-sheet p-4 text-zone-red">
            <Icon name="alert" />
            <div className="min-w-0">
              <p className="font-semibold">{result.title}</p>
              {result.detail && <p className="text-ink-2">{result.detail}</p>}
              {result.hash && <bdi dir="ltr" className="block break-all font-mono text-sm text-ink-2">{result.hash}</bdi>}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-rule pt-3 text-sm text-ink-2">
        <p>{isChain ? CHAIN_NOTE_AR : FINGERPRINT_NOTE_AR}</p>
        {!isChain && <p>استخدم البصمة من الرابط المطبوع عند التحقق من نسخة وصلتك.</p>}
      </div>
    </form>
  );
}

/**
 * The proof moment: the recomputed fingerprint inks in left to right (≈400ms),
 * then the seal is stamped once. Reduced motion shows the end state at once.
 */
function MatchResult({ result }: { result: Result }) {
  const chars = (result.hash ?? "").split("");
  const step = chars.length ? 400 / chars.length : 0;
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-y-[3px] border-double border-diwan bg-sheet px-1 py-4 sm:px-4">
      <div className="min-w-0">
        <p className="display text-[1.9rem] text-diwan">{result.title.replace(/\s*✓$/, "")}</p>
        {result.detail && <p className="text-ink-2">{result.detail}</p>}
        {result.hash && (
          <>
            <p className="mt-2 text-xs text-ink-2">البصمة المحسوبة على جهازك</p>
            <bdi dir="ltr" className="hash-ink block break-all font-mono text-sm" aria-label={result.hash}>
              {chars.map((char, i) => <span key={i} aria-hidden="true" style={{ animationDelay: `${Math.round(i * step)}ms` }}>{char}</span>)}
            </bdi>
          </>
        )}
      </div>
      <SealStamp label="مطابق" className="size-24 [animation-delay:420ms] sm:size-28" />
    </div>
  );
}
