"use client";
// The tripartite supplementary-training agreement as a document: terms, three electronic signatures and the host's
// conflict register. Every portal opens the same document; each party acts only on its own part.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, FileSignature, Loader2, ShieldCheck, Smartphone, Stamp } from "lucide-react";
import { Attachments } from "@/components/attachments";
import type { Account, ConflictEntry, Placement, Signature } from "@/lib/domain/types";
import { useStore } from "@/lib/store";
import { appNow } from "@/lib/session";
import { HOST_CASES, OFFICE_CLIENTS, OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL, CLINIC_ID, CLINIC_NAME, agreementReady, conflictCheck, conflictResolved, dateLabel, hostName } from "@/lib/domain/rules";
import { Chip } from "@/components/ui";

type Party = "home" | "trainee" | "host";
const PARTY_WORD: Record<Party, string> = { home: "الطرف الأول: المكتب الأصلي (صاحب العمل)", trainee: "الطرف الثاني: المتدرب", host: "الطرف الثالث: المكتب المضيف" };
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });
const rnd = () => String(4400000 + Math.floor(Math.random() * 99999));

/** Which party the signed-in account is on this agreement, if any. */
export function partyOf(p: Placement, account: Account, traineeOfficeId?: string): Party | undefined {
  if (account.role === "trainee") return account.refId === p.traineeId ? "trainee" : undefined;
  if (account.role !== "office") return undefined;
  const office = SUPERVISORS.find((s) => s.id === account.refId)?.officeId;
  if (office === p.hostOfficeId) return "host";
  if (office === traineeOfficeId) return "home";
  return undefined;
}

export function agreementNo(p: Placement) { return `AGR-${p.from.slice(0, 4)}-${p.id.replace(/\D/g, "").padStart(3, "0") || p.id.slice(-4).toUpperCase()}`; }

export function AgreementDoc({ p, account }: { p: Placement; account: Account }) {
  const s = useStore();
  const now = appNow();
  const t = s.trainees.find((x) => x.id === p.traineeId)!;
  const home = OFFICES.find((o) => o.id === t.officeId)!;
  const clinic = p.hostOfficeId === CLINIC_ID;
  const host = hostName(p, OFFICES);
  const me = partyOf(p, account, t.officeId);
  const sig = p.signatures ?? {};
  const a = p.agreement ?? { home: false, host: false, trainee: false, conflictCleared: false };
  const [reviewed, setReviewed] = useState(!!p.conflict?.reviewedBy);
  const [done, setDone] = useState("");

  const sign = (party: Party, signature: Signature) => {
    s.updatePlacement(p.id, { signatures: { ...sig, [party]: signature }, agreement: { ...a, [party]: true } });
    void s.log({ actor: account.name, role: account.role, action: `توقيع اتفاقية تدريب تكميلي (${PARTY_WORD[party]})`, refId: p.id, payload: { ref: signature.ref } });
    setDone("وُقّعت الاتفاقية عن طرفك. تصل الهيئة إشعار باكتمال كل توقيع.");
  };
  const approve = () => {
    s.updatePlacement(p.id, { status: "scheduled", conflict: p.conflict ? { ...p.conflict, reviewedBy: account.name, reviewedAt: now.toISOString() } : p.conflict });
    void s.log({ actor: account.name, role: "authority", action: "اعتماد اتفاقية تدريب تكميلي", refId: p.id, payload: { trainee: p.traineeId, from: p.from } });
    setDone(`اعتُمدت الاتفاقية. يبدأ التدريب التكميلي ${dateLabel(p.from)}، ووصل الإشعار للأطراف الثلاثة.`);
  };
  const signers: Record<Party, { name: string; title: string }> = {
    home: { name: SUPERVISORS.find((x) => x.id === t.supervisorId)?.name ?? "", title: `المحامي المشرف · ${home.name}` },
    trainee: { name: t.name, title: `المتدرب · ${home.name}` },
    host: { name: clinic ? "الهيئة السعودية للمحامين" : p.hostSupervisor ?? "", title: clinic ? CLINIC_NAME : `المحامي المشرف · ${host}` },
  };
  const parties: Party[] = ["home", "trainee", "host"];
  const item = PLANS.flatMap((x) => x.items).find((i) => i.id === p.planItemId)?.title ?? AREA_LABEL[p.caseType];
  const ready = agreementReady(p);

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_300px]">
      <article className="card overflow-hidden">
        <header className="relative border-b-2 border-deep bg-sand px-6 py-5">
          <p className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-3">
            <span>الهيئة السعودية للمحامين · الإدارة العامة لشؤون المتدربين</span>
            <span className="num" dir="ltr">{agreementNo(p)}</span>
          </p>
          <h2 className="mt-2 text-[20px] font-bold">اتفاقية تدريب تكميلي</h2>
          <p className="text-[13.5px] text-ink-2">{item} · من <span className="num">{dateLabel(p.from)}</span> إلى <span className="num">{dateLabel(p.to)}</span> · اقترحتها {p.assignedBy}</p>
        </header>

        <section className="px-6 py-5" aria-label="البنود">
          <ol className="space-y-3 text-[14px] leading-relaxed [counter-reset:c]">
            {[
              ["المدة والقضايا", `يحضر الطرف الثاني (${t.name}) ${item} لدى ${host} في المدة المذكورة، في أيام الجلسات فقط، ويبقى تابعًا لمكتبه.`],
              ["علاقة العمل", `يبقى ${home.name} صاحب العمل، ويستمر عقد العمل الموثّق والمكافأة الشهرية دون تغيير. تحكم العلاقة المادة 29 من اللائحة التنفيذية لنظام المحاماة.`],
              ["الإشراف", `يشرف ${signers.host.name} على المتدرب في هذه القضايا ويعتمد جلساتها في مِراس، وتُحتسب في بند «${item}» من الخطة.`],
              ["السرية", "يتعهد المتدرب بعدم إفشاء ما يطّلع عليه لدى المكتب المضيف، ولا ينقل منه مستندًا إلى مكتبه الأصلي."],
              ["تعارض المصالح", "يفحص المكتب المضيف قضاياه المفتوحة مقابل عملاء المكتب الأصلي قبل البدء، ولا يحضر المتدرب قضية يظهر فيها احتمال تعارض."],
              ["الاعتماد والإنهاء", "لا يبدأ التدريب قبل اعتماد الهيئة. لأي طرف إنهاء الاتفاقية بإشعار مكتوب في مِراس، ويبقى ما سُجّل من جلسات محتسبًا."],
            ].map(([h, b], i) => (
              <li key={h} className="grid grid-cols-[28px_1fr] gap-2">
                <span className="num grid size-6 place-items-center rounded-[3px] bg-deep text-[12px] font-bold text-white">{i + 1}</span>
                <p><span className="font-bold">{h}: </span>{b}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-line px-6 py-5" aria-label="التوقيعات">
          <h3 className="mb-3 flex items-center gap-2 font-bold"><FileSignature size={17} className="text-brick" aria-hidden="true" /> التوقيعات</h3>
          <div className="grid gap-3 md:grid-cols-3">
            {parties.map((k) => (
              <SignatureBlock key={k} label={PARTY_WORD[k]} signer={signers[k]} sig={sig[k]} auto={k === "host" && clinic && a.host}
                canSign={me === k && !a[k] && p.status === "proposed" && (k !== "host" || a.conflictCleared)} waitNote={k === "host" && me === "host" && !a.conflictCleared ? "ارفع سجل التعارض أولًا، ثم وقّع." : undefined} onSign={(ref) => sign(k, { by: account.name, title: signers[k].title, at: appNow().toISOString(), ref })} />
            ))}
          </div>
        </section>

        <ConflictSection p={p} account={account} isHost={me === "host"} homeName={home.name} clinic={clinic} />
        <section className="border-t border-line px-6 py-5" aria-label="ملفات الاتفاقية">
          <Attachments refId={`placement:${p.id}`} account={account} canUpload={!!me || account.role === "authority"} canReview={account.role === "authority"} title="ملفات الاتفاقية" hint="النسخة الموقّعة، أو خطاب الموافقة. PDF حتى 15 MB" emptyText="لا ملفات بعد." />
        </section>
      </article>

      <aside className="flex flex-col gap-3 xl:sticky xl:top-20">
        <div className="card p-4">
          <p className="eyebrow">حالة الاتفاقية</p>
          <p className="mt-1 text-[17px] font-bold">{p.status === "proposed" ? (ready ? "جاهزة للاعتماد" : "قيد التوقيع") : p.status === "done" ? "منتهية" : "معتمدة"}</p>
          <ul className="mt-3 space-y-2 text-[13.5px]">
            {[["توقيع المكتب الأصلي", a.home], ["موافقة المتدرب وتعهده بالسرية", a.trainee], [clinic ? "العيادة تابعة للهيئة" : "توقيع المكتب المضيف", a.host], ["سجل التعارض مكتمل", a.conflictCleared]].map(([l, ok]) => (
              <li key={l as string} className="flex items-center gap-2">
                <span className={`grid size-5 shrink-0 place-items-center rounded-full ${ok ? "bg-primary text-white" : "border-2 border-dashed border-ink-3/50"}`}>{ok ? <Check size={12} aria-hidden="true" /> : null}</span>
                <span className={ok ? "" : "text-ink-3"}>{l as string}</span>
              </li>
            ))}
          </ul>
          {done && <p role="status" className="mt-3 rounded-ui bg-ok-wash p-2.5 text-[13px] font-semibold text-ok">{done}</p>}
          {account.role === "authority" && p.status === "proposed" && (
            <div className="mt-4 border-t border-line pt-3">
              {p.conflict && <label className="mb-3 flex items-start gap-2 text-[13px]"><input type="checkbox" className="mt-1 size-4" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} /> راجعت سجل التعارض وما اتخذه المكتب المضيف بشأن كل احتمال</label>}
              <button type="button" className="btn btn-primary w-full" disabled={!ready || (!!p.conflict && !reviewed)} onClick={approve}><Stamp size={16} aria-hidden="true" /> اعتمد الاتفاقية</button>
              {!ready && <p className="mt-2 text-[12.5px] text-ink-3">يتاح الاعتماد بعد التوقيعات الثلاثة واكتمال سجل التعارض.</p>}
            </div>
          )}
        </div>
        <div className="card p-4 text-[13px] text-ink-2">
          <p className="font-bold text-ink">التوقيع الإلكتروني</p>
          <p className="mt-1">يوقّع كل طرف من بوابته بالتحقق عبر نفاذ، ويُحفظ رقم الطلب مع التوقيع في سجل التدقيق.</p>
          {account.role === "authority" && <Link href="/authority/messages" className="mt-2 inline-block font-semibold text-primary hover:underline">راسل الأطراف</Link>}
        </div>
      </aside>
    </div>
  );
}

function SignatureBlock({ label, signer, sig, canSign, onSign, auto, waitNote }: { label: string; signer: { name: string; title: string }; sig?: Signature; canSign: boolean; onSign: (ref: string) => void; auto?: boolean; waitNote?: string }) {
  const [phase, setPhase] = useState<"idle" | "nafath" | "ok">("idle");
  const [code] = useState(() => 10 + Math.floor(Math.random() * 89));
  const [ref] = useState(() => `NFZ-${rnd()}`);
  const cb = useRef(onSign);
  useEffect(() => { cb.current = onSign; });
  useEffect(() => {
    if (phase !== "nafath") return;
    const id = setTimeout(() => { setPhase("ok"); cb.current(ref); }, 2200);
    return () => clearTimeout(id);
  }, [phase, ref]);
  return (
    <div className={`flex min-h-44 flex-col rounded-ui border p-3.5 ${sig || auto ? "border-primary/30 bg-primary-wash/40" : "border-dashed border-ink-3/40 bg-surface"}`}>
      <p className="text-[11.5px] font-semibold text-ink-3">{label}</p>
      <p className="mt-1 font-bold">{signer.name}</p>
      <p className="text-[12px] text-ink-3">{signer.title}</p>
      <div className="mt-auto pt-3">
        {sig ? (
          <>
            <p className="border-b border-ink/30 pb-1 font-[family-name:var(--font-kufi)] text-[18px] font-bold text-deep">{sig.by}</p>
            <p className="mt-1.5 flex items-center gap-1 text-[11.5px] text-ok"><ShieldCheck size={13} aria-hidden="true" /> موقّع عبر نفاذ · <span className="num">{dateLabel(sig.at)} {time(sig.at)}</span></p>
            <p className="num text-[11px] text-ink-3" dir="ltr">{sig.ref}</p>
          </>
        ) : auto ? (
          <p className="flex items-center gap-1 text-[12.5px] font-semibold text-ok"><Check size={14} aria-hidden="true" /> العيادة تابعة للهيئة: لا يلزم توقيع</p>
        ) : phase === "nafath" ? (
          <div className="rounded-ui bg-deep p-3 text-center text-white" role="status">
            <Smartphone size={18} className="mx-auto text-[#E9B48F]" aria-hidden="true" />
            <p className="mt-1 text-[12px] text-white/75">افتح تطبيق نفاذ واختر الرقم</p>
            <p className="num text-[30px] font-bold leading-tight">{code}</p>
            <p className="flex items-center justify-center gap-1 text-[11.5px] text-white/70"><Loader2 size={12} className="spin" aria-hidden="true" /> بانتظار التأكيد</p>
          </div>
        ) : canSign ? (
          <button type="button" className="btn btn-primary w-full" onClick={() => setPhase("nafath")}><FileSignature size={16} aria-hidden="true" /> وقّع عبر نفاذ</button>
        ) : <p className="text-[12.5px] text-ink-3">{waitNote ?? "بانتظار التوقيع"}</p>}
      </div>
    </div>
  );
}

const MATCH_WORD = { none: "لا تعارض", potential: "احتمال تعارض" } as const;

function ConflictSection({ p, account, isHost, homeName, clinic }: { p: Placement; account: Account; isHost: boolean; homeName: string; clinic: boolean }) {
  const s = useStore();
  const t = s.trainees.find((x) => x.id === p.traineeId)!;
  const draftEntries = () => conflictCheck(HOST_CASES[p.hostOfficeId] ?? [], OFFICE_CLIENTS[t.officeId ?? ""] ?? []);
  const [entries, setEntries] = useState<ConflictEntry[]>(() => p.conflict?.entries ?? draftEntries());
  const reg = p.conflict;
  const editing = isHost && p.status === "proposed" && !p.agreement?.conflictCleared;
  const pending = entries.filter((e) => e.match === "potential" && !e.resolution).length;
  const set = (id: string, patch: Partial<ConflictEntry>) => setEntries((xs) => xs.map((e) => e.id === id ? { ...e, ...patch } : e));
  const submit = () => {
    const register = { submittedBy: account.name, submittedAt: appNow().toISOString(), checkedAgainst: homeName, entries };
    s.updatePlacement(p.id, { conflict: register, agreement: { ...p.agreement!, conflictCleared: conflictResolved(register) } });
    void s.log({ actor: account.name, role: account.role, action: "رفع سجل تعارض المصالح", refId: p.id, payload: { matters: entries.length, potential: entries.filter((e) => e.match === "potential").length } });
  };
  if (clinic) return (
    <section className="border-t border-line px-6 py-5"><h3 className="font-bold">سجل التعارض</h3><p className="mt-1 text-[13.5px] text-ink-2">{CLINIC_NAME} لا تمثّل أطرافًا تجارية، فلا يلزم فحص تعارض.</p></section>
  );
  const shown = reg && !editing ? reg.entries : entries;
  const potential = shown.filter((e) => e.match === "potential").length;
  return (
    <section className="border-t border-line px-6 py-5" aria-label="سجل التعارض">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 font-bold"><ShieldCheck size={17} className="text-primary" aria-hidden="true" /> سجل تعارض المصالح</h3>
          <p className="text-[12.5px] text-ink-3">
            قضايا {hostName(p, OFFICES)} المفتوحة مقابل عملاء {homeName} · <span className="num">{shown.length}</span> قضية · <span className="num">{potential}</span> احتمال تعارض
            {reg && !editing ? ` · رفعه ${reg.submittedBy} ${dateLabel(reg.submittedAt)}${reg.reviewedBy ? ` · راجعه ${reg.reviewedBy}` : ""}` : ""}
          </p>
        </div>
        {reg && !editing ? <Chip tone={conflictResolved(reg) ? "ok" : "warn"}>{conflictResolved(reg) ? "مكتمل" : "ينتظر قرار المكتب المضيف"}</Chip> : <Chip tone="neutral">{editing ? "مسودة من مِراس" : "لم يُرفع بعد"}</Chip>}
      </div>
      {!reg && !editing ? (
        <p className="rounded-ui bg-bg p-3 text-[13.5px] text-ink-2">يرفعه المكتب المضيف من بوابته قبل التوقيع. تُطابَق قضاياه المفتوحة آليًا مع عملاء {homeName}، ويقرر هو في كل احتمال.</p>
      ) : (
        <div className="overflow-x-auto rounded-ui border border-line">
          <table className="dtable">
            <caption className="sr-only">سجل تعارض المصالح</caption>
            <thead><tr><th scope="col">القضية</th><th scope="col" className="hide-sm">الموكّل</th><th scope="col">الخصم</th><th scope="col">النتيجة</th></tr></thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.id} className={e.match === "potential" ? "bg-warn-wash/40" : ""}>
                  <td><span className="num block text-[13px] font-semibold" dir="ltr">{e.caseRef}</span><span className="text-[12px] text-ink-3">{AREA_LABEL[e.caseType]} · {e.court}</span></td>
                  <td className="hide-sm">{e.hostClient}</td>
                  <td>{e.opponent}</td>
                  <td className="min-w-48">
                    <Chip tone={e.match === "none" ? "ok" : "warn"}>{MATCH_WORD[e.match]}</Chip>
                    {e.reason && <span className="mt-1 block text-[12px] text-warn">{e.reason}</span>}
                    {e.match === "potential" && editing && (
                      <div className="mt-2 flex flex-col gap-1.5 text-[12.5px]">
                        {([["excluded", "يُستبعد المتدرب من هذه القضية"], ["cleared", "لا تعارض بعد المراجعة"]] as const).map(([k, l]) => (
                          <label key={k} className="flex items-center gap-1.5"><input type="radio" name={`r-${e.id}`} className="size-4" checked={e.resolution === k} onChange={() => set(e.id, { resolution: k, note: k === "excluded" ? "لا يحضر المتدرب هذه القضية ولا يطّلع على ملفها." : e.note })} />{l}</label>
                        ))}
                        {e.resolution === "cleared" && <label className="text-[12px] font-semibold text-ink-2">سبب عدم التعارض<input className="field mt-1 min-h-9 text-[12.5px] font-normal" value={e.note ?? ""} onChange={(ev) => set(e.id, { note: ev.target.value })} /></label>}
                      </div>
                    )}
                    {e.resolution && !editing && <span className="mt-1 block text-[12px] text-ink-2">{e.resolution === "excluded" ? "استُبعد المتدرب من القضية" : `لا تعارض: ${e.note ?? ""}`}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12.5px] text-ink-3">{pending ? `حدّد القرار في ${pending === 1 ? "احتمال واحد" : `${pending} احتمالات`} قبل الرفع.` : "المطابقة آلية؛ القرار في كل احتمال للمكتب المضيف."}</p>
          <button type="button" className="btn btn-secondary" disabled={pending > 0} onClick={submit}>ارفع سجل التعارض</button>
        </div>
      )}
    </section>
  );
}
