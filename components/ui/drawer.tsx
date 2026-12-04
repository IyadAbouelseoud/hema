"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./controls";
import { Icon } from "./icon";

export function Drawer({ open, onClose, title, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;

    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog ref={dialog} aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-full max-w-md overflow-y-auto border-s border-rule bg-sheet p-6 text-ink shadow-lg open:animate-[drawer-enter_240ms_ease-out] backdrop:bg-ink/45">
      <header className="mb-4 flex items-center justify-between gap-4 border-b border-rule pb-3">
        <h2 id={titleId} className="text-xl font-semibold">{title}</h2>
        <Button variant="text" aria-label="إغلاق" onClick={onClose}><Icon name="close" /></Button>
      </header>
      {children}
    </dialog>
  );
}
