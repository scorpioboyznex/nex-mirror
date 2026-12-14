import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "nex-mirror — mirror any website into Next.js",
  description:
    "Give your AI coding agent a URL. nex-mirror recons the site, extracts design tokens, rebuilds it section by section, and verifies the result visually.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
