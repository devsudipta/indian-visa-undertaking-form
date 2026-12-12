import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Visa Undertaking Form",
  description: "Private, browser-only visa undertaking document preparation.",
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
