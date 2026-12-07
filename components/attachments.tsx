"use client";
// One attachment workflow for every record that carries files: upload, open, review (approve or return with a note), versions.
// Used by tasks, monthly reports, messages, licence requests, inspections and agreements. Bytes stay in this browser (lib/files.ts).
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Download, Eye, FileImage, FileText, History, Paperclip, RotateCcw, Upload, X } from "lucide-react";
import type { Account, Attachment } from "@/lib/domain/types";
import { useStore } from "@/lib/store";
import { appNow } from "@/lib/session";
import { dateLabel } from "@/lib/domain/rules";
import { getFile, putFile } from "@/lib/files";
import { Chip, type Tone } from "@/components/ui";

const uid = () => Math.random().toString(36).slice(2, 9);
const MAX_BYTES = 15 * 1024 * 1024;
const ACCEPT = ".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.txt";

const STATUS: Record<Attachment["status"], { word: string; tone: Tone }> = {
  submitted: { word: "بانتظار المراجعة", tone: "info" },
  approved: { word: "معتمد", tone: "ok" },
  returned: { word: "أُعيد بملاحظة", tone: "warn" },
};

export const sizeLabel = (n: number) => n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
const ext = (name: string) => (name.split(".").pop() ?? "").toLowerCase();
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });

/** File-type tile: the extension, coloured by family, so a list of files scans by type at a glance. */
function TypeTile({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const e = ext(name);
  const fam = e === "pdf" ? "bg-risk-wash text-risk" : e.startsWith("doc") ? "bg-info-wash text-info" : ["png", "jpg", "jpeg", "webp"].includes(e) ? "bg-ok-wash text-ok" : "bg-line-soft text-ink-2";
  const Icon = ["png", "jpg", "jpeg", "webp"].includes(e) ? FileImage : FileText;
  return (
    <span className={`relative grid shrink-0 place-items-center rounded-[6px] ${fam} ${size === "sm" ? "size-8" : "size-11"}`} aria-hidden="true">
      <Icon size={size === "sm" ? 15 : 18} strokeWidth={1.8} />
      {size === "md" && <span className="absolute -bottom-1.5 rounded-[3px] bg-surface px-1 text-[9.5px] font-bold uppercase leading-[14px] shadow-[0_0_0_1px_var(--color-line)]" dir="ltr">{e || "file"}</span>}
    </span>
  );
}

/** Group versions by document, newest version last in each group. */
function useDocs(refId: string) {
  const all = useStore((s) => s.attachments);
  return useMemo(() => {
    const mine = all.filter((a) => a.refId === refId);
    const by = new Map<string, Attachment[]>();
    for (const a of mine) by.set(a.docId, [...(by.get(a.docId) ?? []), a]);
    return [...by.values()].map((v) => v.sort((a, b) => a.version - b.version));
  }, [all, refId]);
}

export function useAttachmentCount(refId: string) {
  return useDocs(refId).length;
}

interface Props {
  refId: string;
  account: Account;
  /** Who may add files or new versions. */
  canUpload?: boolean;
  /** Who may approve or return a version. */
  canReview?: boolean;
  title?: string;
  hint?: string;
  /** Called after a file is attached, e.g. to record the name on the task. */
  onAttached?: (a: Attachment) => void;
  /** Called after a review, so the page can log or move the record along. */
  onReviewed?: (a: Attachment, status: Attachment["status"]) => void;
  emptyText?: string;
}

export function Attachments({ refId, account, canUpload = false, canReview = false, title = "المرفقات", hint, onAttached, onReviewed, emptyText }: Props) {
  const docs = useDocs(refId);
  const [viewing, setViewing] = useState<Attachment | null>(null);
  return (
    <section aria-label={title} className="space-y-2">
      <div className="flex items-center gap-2">
        <Paperclip size={15} className="text-ink-3" aria-hidden="true" />
        <h4 className="text-[13.5px] font-bold">{title}</h4>
        {docs.length > 0 && <span className="num rounded-full bg-line-soft px-1.5 text-[12px] font-semibold text-ink-2">{docs.length}</span>}
      </div>
      {docs.length === 0 && !canUpload && <p className="text-[12.5px] text-ink-3">{emptyText ?? "لا ملفات مرفقة."}</p>}
      {docs.length > 0 && (
        <ul className="space-y-2">
          {docs.map((versions) => (
            <DocRow key={versions[0].docId} versions={versions} account={account} canUpload={canUpload} canReview={canReview} onOpen={setViewing} onAttached={onAttached} onReviewed={onReviewed} />
          ))}
        </ul>
      )}
      {canUpload && <Dropzone refId={refId} account={account} hint={hint} onAttached={onAttached} />}
      {viewing && <Viewer a={viewing} versions={docs.find((v) => v[0].docId === viewing.docId) ?? [viewing]} onPick={setViewing} onClose={() => setViewing(null)} />}
    </section>
  );
}

function DocRow({ versions, account, canUpload, canReview, onOpen, onAttached, onReviewed }: {
  versions: Attachment[]; account: Account; canUpload: boolean; canReview: boolean;
  onOpen: (a: Attachment) => void; onAttached?: (a: Attachment) => void; onReviewed?: (a: Attachment, s: Attachment["status"]) => void;
}) {
  const latest = versions[versions.length - 1];
  const [showHistory, setShowHistory] = useState(false);
  const [returning, setReturning] = useState(false);
  const [note, setNote] = useState("");
  const [newVersion, setNewVersion] = useState(false);
  const review = useStore((s) => s.reviewAttachment);
  const log = useStore((s) => s.log);
  const st = STATUS[latest.status];
  const ownFile = latest.by === account.name;

  const decide = (status: Attachment["status"]) => {
    const at = appNow().toISOString();
    review(latest.id, status, account.name, at, status === "returned" ? note.trim() : undefined);
    void log({ actor: account.name, role: account.role, action: status === "approved" ? `اعتماد الملف «${latest.name}»` : `إعادة الملف «${latest.name}» بملاحظة`, refId: latest.refId, payload: { version: latest.version, note } });
    onReviewed?.({ ...latest, status }, status);
    setReturning(false); setNote("");
  };

  return (
    <li className="rounded-ui border border-line bg-surface">
      <div className="flex items-start gap-3 p-3">
        <TypeTile name={latest.name} />
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => onOpen(latest)} className="block max-w-full truncate text-start text-[14px] font-semibold text-ink hover:text-primary hover:underline" dir="auto">{latest.name}</button>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-ink-3">
            <span className="num rounded-[3px] bg-line-soft px-1 font-semibold text-ink-2" dir="ltr">v{latest.version}</span>
            <span className="num" dir="ltr">{sizeLabel(latest.size)}</span>
            <span aria-hidden="true">·</span>
            <span>{latest.by}</span>
            <span aria-hidden="true">·</span>
            <span className="num">{dateLabel(latest.at)} {timeLabel(latest.at)}</span>
          </p>
          {latest.note && <p className="mt-1 text-[12.5px] text-ink-2">«{latest.note}»</p>}
          {latest.status === "returned" && latest.reviewNote && (
            <p className="mt-1.5 rounded-[6px] border-s-2 border-warn bg-warn-wash px-2 py-1 text-[12.5px] text-ink"><b className="font-semibold">{latest.reviewedBy}:</b> {latest.reviewNote}</p>
          )}
        </div>
        <Chip tone={st.tone} dot>{st.word}</Chip>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-line-soft px-3 py-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onOpen(latest)}><Eye size={14} aria-hidden="true" /> فتح</button>
        {versions.length > 1 && (
          <button type="button" className="btn btn-ghost btn-sm" aria-expanded={showHistory} onClick={() => setShowHistory((v) => !v)}>
            <History size={14} aria-hidden="true" /> <span className="num">{versions.length}</span> نسخ <ChevronDown size={13} className={`transition-transform ${showHistory ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        )}
        {canUpload && ownFile && latest.status !== "approved" && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setNewVersion((v) => !v)}><Upload size={14} aria-hidden="true" /> نسخة جديدة</button>
        )}
        {canReview && latest.status === "submitted" && !ownFile && (
          <span className="ms-auto flex gap-1.5">
            <button type="button" className="btn btn-soft btn-sm" onClick={() => setReturning((v) => !v)}><RotateCcw size={14} aria-hidden="true" /> أعده بملاحظة</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => decide("approved")}><Check size={14} aria-hidden="true" /> اعتمد الملف</button>
          </span>
        )}
      </div>

      {returning && (
        <div className="space-y-2 border-t border-line-soft bg-bg px-3 py-3">
          <label className="block text-[12.5px] font-semibold" htmlFor={`rn-${latest.id}`}>ما الذي يحتاج تعديلًا؟</label>
          <textarea id={`rn-${latest.id}`} className="field min-h-20" value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: أضف السوابق في الدفع الثاني، وصحّح رقم القضية في الصفحة الأولى." />
          <div className="flex justify-end gap-1.5">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReturning(false)}>إلغاء</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={!note.trim()} onClick={() => decide("returned")}>أرسل الملاحظة</button>
          </div>
        </div>
      )}

      {newVersion && (
        <div className="border-t border-line-soft bg-bg p-3">
          <Dropzone refId={latest.refId} account={account} docId={latest.docId} nextVersion={latest.version + 1} onAttached={(a) => { setNewVersion(false); onAttached?.(a); }} />
        </div>
      )}

      {showHistory && (
        <ol className="relative space-y-3 border-t border-line-soft px-3 py-3 ps-8">
          <span className="absolute inset-y-4 start-[19px] w-px bg-line" aria-hidden="true" />
          {[...versions].reverse().map((v) => (
            <li key={v.id} className="relative">
              <span className={`absolute -start-[17px] top-1 size-2.5 rounded-full ring-2 ring-surface ${v.status === "approved" ? "bg-ok" : v.status === "returned" ? "bg-warn" : "bg-info"}`} aria-hidden="true" />
              <p className="flex flex-wrap items-center gap-x-2 text-[12.5px]">
                <button type="button" onClick={() => onOpen(v)} className="num font-semibold text-primary hover:underline" dir="ltr">v{v.version}</button>
                <span className="text-ink-2">{v.by} · <span className="num">{dateLabel(v.at)} {timeLabel(v.at)}</span></span>
                <span className="text-ink-3">{STATUS[v.status].word}</span>
              </p>
              {v.note && <p className="text-[12.5px] text-ink-2">«{v.note}»</p>}
              {v.reviewNote && <p className="text-[12.5px] text-warn">{v.reviewedBy}: {v.reviewNote}</p>}
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

/** Drop or pick a file, add a short note, then attach. Also used for a new version of an existing document. */
export function Dropzone({ refId, account, hint, docId, nextVersion = 1, onAttached, compact = false }: {
  refId: string; account: Account; hint?: string; docId?: string; nextVersion?: number; onAttached?: (a: Attachment) => void; compact?: boolean;
}) {
  const add = useStore((s) => s.addAttachment);
  const log = useStore((s) => s.log);
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const pick = (f?: File) => {
    setError("");
    if (!f) return;
    if (f.size > MAX_BYTES) { setError(`حجم الملف ${sizeLabel(f.size)}، والحد الأعلى 15 MB.`); return; }
    setFile(f);
  };

  const attach = async () => {
    if (!file) return;
    setBusy(true);
    const id = `at-${uid()}`;
    try { await putFile(id, file); } catch { /* the record still lists the file; the viewer offers what it can */ }
    const a: Attachment = {
      id, docId: docId ?? `doc-${uid()}`, refId, name: file.name, size: file.size, mime: file.type || "application/octet-stream",
      version: nextVersion, by: account.name, role: account.role, at: appNow().toISOString(), note: note.trim() || undefined, status: "submitted", blobKey: id,
    };
    add(a);
    void log({ actor: account.name, role: account.role, action: nextVersion > 1 ? `رفع النسخة ${nextVersion} من «${file.name}»` : `إرفاق «${file.name}»`, refId, payload: { size: file.size } });
    onAttached?.(a);
    setFile(null); setNote(""); setBusy(false);
  };

  if (file) {
    return (
      <div className="rounded-ui border border-primary/40 bg-primary-wash/50 p-3">
        <div className="flex items-center gap-3">
          <TypeTile name={file.name} size="sm" />
          <p className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold" dir="auto">{file.name}</span><span className="num text-[12px] text-ink-3" dir="ltr">{sizeLabel(file.size)}{nextVersion > 1 ? ` · v${nextVersion}` : ""}</span></p>
          <button type="button" className="btn btn-ghost btn-sm" aria-label="إزالة الملف" onClick={() => setFile(null)}><X size={14} aria-hidden="true" /></button>
        </div>
        <label className="mt-2 block text-[12.5px] font-semibold" htmlFor={`fn-${refId}-${nextVersion}`}>{nextVersion > 1 ? "ما الذي تغيّر في هذه النسخة؟" : "ملاحظة للمراجع (اختيارية)"}</label>
        <input id={`fn-${refId}-${nextVersion}`} className="field mt-1" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="mt-2 flex justify-end"><button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={attach}><Paperclip size={14} aria-hidden="true" /> {nextVersion > 1 ? `ارفع النسخة ${nextVersion}` : "أرفق الملف"}</button></div>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files?.[0]); }}
        className={`flex w-full items-center gap-3 rounded-ui border border-dashed px-3 text-start transition-colors ${compact ? "py-2" : "py-3"} ${over ? "border-primary bg-primary-wash" : "border-ink-3/40 bg-bg hover:border-primary hover:bg-primary-wash/40"}`}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface text-primary shadow-[0_0_0_1px_var(--color-line)]" aria-hidden="true"><Upload size={15} /></span>
        <span className="min-w-0">
          <span className="block text-[13.5px] font-semibold">{nextVersion > 1 ? "اختر النسخة الجديدة" : "اسحب الملف هنا أو اختره من جهازك"}</span>
          <span className="block text-[12px] text-ink-3">{hint ?? "PDF أو Word أو صورة، حتى 15 MB"}</span>
        </span>
      </button>
      <input ref={input} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      {error && <p role="alert" className="mt-1 text-[12.5px] text-risk">{error}</p>}
    </div>
  );
}

/** Small file chips for dense places (message bubbles, table rows). Each opens the same viewer. */
export function AttachmentChips({ refId }: { refId: string }) {
  const docs = useDocs(refId);
  const [viewing, setViewing] = useState<Attachment | null>(null);
  if (!docs.length) return null;
  return (
    <>
      <span className="mt-2 flex flex-wrap gap-1.5">
        {docs.map((v) => {
          const a = v[v.length - 1];
          return (
            <button key={a.docId} type="button" onClick={() => setViewing(a)} className="inline-flex max-w-full items-center gap-2 rounded-ui border border-line bg-surface py-1 pe-2.5 ps-1 text-[12.5px] font-semibold transition-colors hover:border-primary">
              <TypeTile name={a.name} size="sm" />
              <span className="min-w-0 text-start"><span className="block truncate" dir="auto">{a.name}</span><span className="num block text-[11px] font-normal text-ink-3" dir="ltr">{sizeLabel(a.size)}{v.length > 1 ? ` · v${a.version}` : ""}</span></span>
            </button>
          );
        })}
      </span>
      {viewing && <Viewer a={viewing} versions={docs.find((v) => v[0].docId === viewing.docId) ?? [viewing]} onPick={setViewing} onClose={() => setViewing(null)} />}
    </>
  );
}

function Viewer({ a, versions, onPick, onClose }: { a: Attachment; versions: Attachment[]; onPick: (a: Attachment) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      className="m-auto h-[min(92vh,900px)] w-[min(96vw,880px)] overflow-hidden rounded-card bg-surface p-0 text-ink shadow-2xl backdrop:bg-deep/60">
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-3 border-b border-line px-4 py-3">
          <TypeTile name={a.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-bold" dir="auto">{a.name}</p>
            <p className="text-[12px] text-ink-3">{a.by} · <span className="num">{dateLabel(a.at)}</span> · <span className="num" dir="ltr">{sizeLabel(a.size)}</span></p>
          </div>
          {versions.length > 1 && (
            <label className="flex items-center gap-1 text-[12px] text-ink-2">
              <span className="sr-only">النسخة</span>
              <select className="field py-1 text-[12.5px]" value={a.id} onChange={(e) => onPick(versions.find((v) => v.id === e.target.value)!)}>
                {[...versions].reverse().map((v) => <option key={v.id} value={v.id}>{`النسخة ${v.version} · ${STATUS[v.status].word}`}</option>)}
              </select>
            </label>
          )}
          <button type="button" className="btn btn-ghost btn-sm" aria-label="إغلاق" onClick={() => ref.current?.close()}><X size={16} aria-hidden="true" /></button>
        </header>
        <ViewerBody key={a.id} a={a} />
        {a.status === "returned" && a.reviewNote && (
          <footer className="border-t border-line bg-warn-wash px-4 py-2 text-[12.5px]"><b>{a.reviewedBy}:</b> {a.reviewNote}</footer>
        )}
      </div>
    </dialog>
  );
}

function ViewerBody({ a }: { a: Attachment }) {
  const [loaded, setLoaded] = useState<{ url: string | null; text: string | null; state: "loading" | "ready" | "missing" }>({ url: null, text: null, state: "loading" });
  useEffect(() => {
    let live = true; let made: string | null = null;
    (async () => {
      const blob = a.blobKey ? await getFile(a.blobKey).catch(() => undefined) : undefined;
      if (!live) return;
      if (!blob) { setLoaded({ url: null, text: null, state: a.excerpt ? "ready" : "missing" }); return; }
      made = URL.createObjectURL(blob);
      const text = a.mime.startsWith("text/") ? await blob.text() : null;
      if (live) setLoaded({ url: made, text, state: "ready" });
    })();
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [a]);
  const { url, text, state } = loaded;
  const isImg = a.mime.startsWith("image/");
  const isPdf = a.mime === "application/pdf";
  return (
    <div className="relative min-h-0 flex-1 overflow-auto bg-bg">
      {url && <a href={url} download={a.name} className="btn btn-soft btn-sm absolute end-3 top-3 z-10 shadow"><Download size={14} aria-hidden="true" /> تنزيل</a>}
      {state === "loading" && <p className="p-6 text-[13px] text-ink-3">جارٍ فتح الملف…</p>}
      {state === "ready" && url && isImg && (
        // eslint-disable-next-line @next/next/no-img-element -- local blob URL, not an optimisable asset
        <img src={url} alt={a.name} className="mx-auto max-h-full max-w-full object-contain p-4" />
      )}
      {state === "ready" && url && isPdf && <iframe src={url} title={a.name} className="h-full w-full" />}
      {state === "ready" && text !== null && <pre className="whitespace-pre-wrap p-6 font-sans text-[14px] leading-7">{text}</pre>}
      {state === "ready" && !url && a.excerpt && (
        <article className="mx-auto my-6 w-[min(92%,640px)] rounded-[4px] bg-surface px-8 py-10 shadow-[0_1px_3px_rgb(0_0_0/0.12),0_8px_24px_rgb(0_0_0/0.06)]">
          {a.excerpt.split("\n\n").map((para, i) => (
            <p key={i} className={`whitespace-pre-line text-[14px] leading-7 ${i === 0 ? "mb-5 border-b border-line pb-4 text-center text-[16px] font-bold" : "mb-4"}`}>{para}</p>
          ))}
          <p className="mt-8 text-[11.5px] text-ink-3">الصفحة 1 · النسخة <span className="num">{a.version}</span></p>
        </article>
      )}
      {state === "ready" && url && !isImg && !isPdf && text === null && (
        <div className="grid h-full place-items-center p-6 text-center">
          <div><TypeTile name={a.name} /><p className="mt-4 text-[14px] font-semibold">لا يعرض المتصفح هذا النوع من الملفات</p><p className="mt-1 text-[12.5px] text-ink-3">نزّل الملف وافتحه في Word.</p></div>
        </div>
      )}
      {state === "missing" && <p className="p-6 text-[13px] text-ink-3">الملف محفوظ على جهاز من رفعه. اطلبه في الرسائل إن احتجت نسخة.</p>}
    </div>
  );
}
