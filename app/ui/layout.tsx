import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "مراجعة المكوّنات", robots: { index: false, follow: false } };

export default function UiLayout({ children }: { children: ReactNode }) {
  return children;
}
