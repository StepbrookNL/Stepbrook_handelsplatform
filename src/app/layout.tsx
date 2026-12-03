import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Certificatenhandel",
  description: "Handelsplatform voor certificaten van aandelen in een besloten vennootschap",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
