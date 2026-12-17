import type { Metadata } from "next";
import { MobileNav } from "@/components/MobileNav";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mana PeddiReddyPalli",
  description: "Peddireddipalle village — Sankranthi Sambaralu and community information",
  icons: {
    icon: "/village-logo.jpg",
    apple: "/village-logo.jpg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="te">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans:ital,wght@0,400;0,600;0,700&family=Noto+Sans+Telugu:wght@400;600;700&family=Playfair+Display:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans text-village-navy antialiased">
        <SiteHeader />
        <main className="page-shell">{children}</main>
        <SiteFooter />
        <MobileNav />
      </body>
    </html>
  );
}