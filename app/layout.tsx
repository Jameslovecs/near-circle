import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Near — Your people, your space",
  description:
    "A quieter place for your people. Share moments with intentional circles and let your social boundaries grow with you.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
