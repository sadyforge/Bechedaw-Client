import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bechedaw.com",
  description: "A trusted community marketplace for pre-owned goods"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

