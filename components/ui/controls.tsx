import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "./icon";

type Variant = "primary" | "secondary" | "text";

export function Button({ variant = "primary", type = "button", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type={type} className={`control control-${variant} ${className}`} {...props} />;
}

export function ButtonLink({ variant = "text", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`control control-${variant} ${className}`} {...props} />;
}

type FieldAttributes = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

export function Field({ id, label, hint, error, children }: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  children: (attributes: FieldAttributes) => ReactNode;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="grid gap-1">
      <label className="font-medium" htmlFor={id}>{label}</label>
      {hint && <p id={hintId} className="text-sm text-ink-2">{hint}</p>}
      {children({ id, "aria-describedby": [hintId, errorId].filter(Boolean).join(" ") || undefined, "aria-invalid": error ? true : undefined })}
      {error && <p id={errorId} className="flex items-start gap-2 text-sm text-zone-red"><Icon name="alert" />{error}</p>}
    </div>
  );
}
