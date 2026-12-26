import type { Metadata, Viewport } from "next";
import { hankenGrotesk } from "@/config/landingpanel/fonts";
import { siteConfig } from "@/config/landingpanel/site.config";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name}: ${siteConfig.title}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${hankenGrotesk.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
