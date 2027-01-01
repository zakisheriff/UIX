import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@zakisheriff/liquid-glass/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://uix.theatom.lk"),
  title: "UIX",
  description: "React components that behave like real materials.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
