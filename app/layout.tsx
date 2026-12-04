import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-plex", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "إنصاف — ملف الوقائع", template: "%s | إنصاف" },
  description: "سجلّ يملكه المتدرب، يحمي حقه ويحمي الرخصة",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={`${plex.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        <div className="no-print border-b border-rule py-1 text-center text-sm text-ink-2">نموذج افتراضي — جميع البيانات خيالية</div>
        {children}
      </body>
    </html>
  );
}
