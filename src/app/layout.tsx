import type { Metadata } from "next";
import "./globals.css";
import { SessionProvider } from "next-auth/react";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "땅콩위키",
  description: "누구나 편집하는 한국어 위키",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="bg-gray-50 text-gray-900 antialiased min-h-screen">
        <SessionProvider>
          <Navbar />
          <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
          <footer className="border-t border-gray-200 mt-12 py-6 text-center text-sm text-gray-500">
            땅콩위키 — 누구나 편집할 수 있는 위키
          </footer>
        </SessionProvider>
      </body>
    </html>
  );
}
