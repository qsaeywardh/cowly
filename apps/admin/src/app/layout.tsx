import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "COWLY Admin",
  description: "The Operating System for Cattle Farming — platform administration",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
