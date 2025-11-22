import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SetupCheck } from "@/components/setup-check";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "All-in-One Calendar",
  description: "Unified calendar platform connecting Google Calendar and Microsoft Teams",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SetupCheck>{children}</SetupCheck>
        <Toaster />
      </body>
    </html>
  );
}
