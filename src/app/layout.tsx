import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Stories & Scripture: By Faith",
  description:
    "A Netflix-style Bible study experience for Gen Z. Stories & Scripture presents By Faith — 16 episodes across 3 seasons, the heroes of Hebrews 11, from Abel to Jacob. Read, pause, discuss.",
  applicationName: "Stories & Scripture",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "By Faith",
  },
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "Stories & Scripture: By Faith",
    description:
      "Stories & Scripture presents By Faith — the heroes of Hebrews 11 as a binge-worthy saga. 3 seasons · 16 episodes.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a0a0f",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
