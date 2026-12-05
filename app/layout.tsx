import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_Arabic, Markazi_Text } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-plex", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });
const markazi = Markazi_Text({ subsets: ["arabic"], weight: ["500", "600", "700"], variable: "--font-markazi", display: "swap" });

export const metadata: Metadata = {
  title: { default: "إنصاف — ملف الوقائع", template: "%s | إنصاف" },
  description: "سجلّ يملكه المتدرب، يحمي حقه ويحمي الرخصة",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={`${plex.variable} ${mono.variable} ${markazi.variable}`}>
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        <div className="no-print flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-rule bg-sheet px-6 py-1.5 text-sm text-ink-2 lg:px-12">
          <span className="rounded-[2px] border border-dashed border-ink-2 px-1.5 text-xs">نموذج افتراضي</span>
          <span>جميع الأسماء والمبالغ والمكاتب في هذا النموذج خيالية.</span>
        </div>
        {children}
      </body>
    </html>
  );
}
