import type { Metadata } from "next";
import { Geist_Mono, IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import { AppToaster } from "@/components/providers/app-toaster";
import "./globals.css";

const arabicSans = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const latinSans = Plus_Jakarta_Sans({
  variable: "--font-latin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const monoCode = Geist_Mono({
  variable: "--font-mono-code",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "عقاري برو | نظام إدارة العقارات",
    template: "%s | عقاري برو",
  },
  description:
    "منصة احترافية لإدارة العقارات والعملاء المحتملين والمواعيد والتحليلات ومركز نشاط الذكاء الاصطناعي.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${arabicSans.variable} ${latinSans.variable} ${monoCode.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground font-sans selection:bg-royal-100 selection:text-royal-700">
        {children}
        <AppToaster />
      </body>
    </html>
  );
}
