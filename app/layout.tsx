import type { Metadata } from "next";
import "./globals.css"; // <--- This line imports your styles!

export const metadata: Metadata = {
  title: "Watchtower Dashboard",
  description: "Crypto prices and safety scores",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}