import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ConsoleShell } from "@/components/console/shell";

// Owner: M5-console.
export const metadata: Metadata = { title: { default: "إدارة المنصة", template: "%s | إدارة المنصة" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <ConsoleShell area="admin">{children}</ConsoleShell>;
}
