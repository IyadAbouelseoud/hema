import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Noto_Kufi_Arabic } from "next/font/google";
import "./globals.css";

const kufi = Noto_Kufi_Arabic({ subsets: ["arabic"], weight: ["800"], variable: "--font-kufi", display: "swap" });
const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-plex", display: "swap" });

export const metadata: Metadata = {
  title: { default: "مِراس · من التخرّج إلى الرخصة", template: "%s | مِراس" },
  description: "منصة المحامين المتدربين: الفرص، والخطة التدريبية، والتقارير الشهرية، والرخصة في مكان واحد، بإشراف الهيئة السعودية للمحامين.",
};

export const viewport: Viewport = { themeColor: "#0A5C45" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={`${plex.variable} ${kufi.variable}`}>
      <body className="min-h-screen bg-bg font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
