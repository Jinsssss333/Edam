import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import "./records.css";
import "./print.css";

export const metadata: Metadata = {
  title: "Listen · Edam",
  manifest: "/manifest.webmanifest",
  description: "A simple headphone player for spatial sound.",
  icons: { icon: "/icons/edam.svg" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
