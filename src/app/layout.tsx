import type { Metadata } from "next";
import { Suspense } from "react";
import {
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Newsreader,
  Noto_Sans_Devanagari,
} from "next/font/google";
import { AuthToast } from "@/components/AuthToast";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "URJASATHI — Intelligent Electricity Grievance Companion",
  description:
    "AI-assisted electricity grievance triage, safety hazard escalation, and consumer tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable} ${newsreader.variable} ${notoDevanagari.variable}`}
    >
      <body className="bg-grid-paper text-light-on-surface font-body antialiased min-h-screen">
        {children}
        <Suspense fallback={null}>
          <AuthToast />
        </Suspense>
      </body>
    </html>
  );
}
