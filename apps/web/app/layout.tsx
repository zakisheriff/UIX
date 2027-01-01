import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@zakisheriff/liquid-glass/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://uix.theatom.lk"),
  title: "UIX",
  description: "A collection of interactive React components. Try them live, then install them from npm.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff" },
    { media: "(prefers-color-scheme: dark)", color: "#000" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
