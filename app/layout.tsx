import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Indian Stock Market Analysis",
  description: "Comprehensive stock market analysis for NSE/BSE with technical and fundamental analysis",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
