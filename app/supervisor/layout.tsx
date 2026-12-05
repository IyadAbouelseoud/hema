import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ConsoleShell } from "@/components/console/shell";

// Owner: M5-console.
export const metadata: Metadata = { title: "واجهة المحامي المشرف", robots: { index: false, follow: false } };

export default function SupervisorLayout({ children }: { children: ReactNode }) {
  return <ConsoleShell area="supervisor">{children}</ConsoleShell>;
}
