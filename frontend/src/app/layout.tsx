import type { Metadata } from "next";
import "./globals.css";
import "@/styles/dashboard.css";
import "@/styles/modal.css";

export const metadata: Metadata = {
  title: "GrowEasy CRM - AI Lead Importer",
  description: "Intelligently map and extract CRM leads from any valid CSV layout using AI batch processing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
