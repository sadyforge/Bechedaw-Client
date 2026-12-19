import type { Metadata } from "next";
import "./globals.css";
import ToastHost from "../components/toast";
import { WishlistProvider } from "../components/wishlist-context";

export const metadata: Metadata = {
  title: "Bechedaw.com",
  description: "A trusted community marketplace for pre-owned goods"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning><WishlistProvider><ToastHost />{children}</WishlistProvider></body>
    </html>
  );
}

