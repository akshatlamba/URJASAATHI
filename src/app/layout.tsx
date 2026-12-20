import type { Metadata } from "next";
import { Inter, Noto_Sans_Devanagari, Spline_Sans_Mono } from "next/font/google";
import { Suspense } from "react";
import { AuthToast } from "@/components/AuthToast";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const splineMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-spline-mono",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "URJASATHI — Intelligent Electricity Grievance Companion",
  description:
    "Unified Consumer Portal, Operator Command Center, and Field Technician App for electricity grievance triage, outage monitoring, and safety escalation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${splineMono.variable} ${notoDevanagari.variable}`}
    >
      <body className="antialiased min-h-screen bg-surface text-on-surface">
        {children}
        <Suspense fallback={null}>
          <AuthToast />
        </Suspense>
      </body>
    </html>
  );
}
