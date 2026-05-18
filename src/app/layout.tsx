import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Print3DLab",
  description: "Prototype local de conversion image 2D vers STL simple."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
