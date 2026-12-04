import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "700"], variable: "--font-plex" });

export const metadata: Metadata = { title: "إنصاف — ملف الوقائع", description: "نموذج أولي لهاكاثون — بيانات افتراضية" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={plex.variable}>
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased" style={{ fontFamily: "var(--font-plex), sans-serif" }}>
        <div className="bg-amber-100 py-1 text-center text-xs text-amber-900">نموذج افتراضي — جميع البيانات خيالية</div>
        {children}
      </body>
    </html>
  );
}
