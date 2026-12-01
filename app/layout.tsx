import type { Metadata } from "next";

import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCurrentUser } from "@/lib/auth";
import { CONTENT_DEFAULTS, getContent } from "@/lib/data/admin";

import "./globals.css";

const siteOrigin = process.env.APP_ORIGIN ?? "https://rnrtechnologies.net";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: "RNR Technology — Your Trusted Partner in IT Hardware Distribution",
    template: "%s · RNR Technology",
  },
  description:
    "B2B distribution for laptops, desktops, servers, networking, storage and displays. Stock visibility, configuration and multi-product quotations for resellers and IT teams.",
  keywords: [
    "IT hardware distribution",
    "B2B IT hardware distributor",
    "wholesale laptops",
    "enterprise servers",
    "networking equipment distribution",
  ],
  openGraph: {
    type: "website",
    siteName: "RNR Technology",
    title: "RNR Technology — Your Trusted Partner in IT Hardware Distribution",
    description:
      "Sixteen manufacturer lines, fourteen catalog departments and a named account manager for every trade buyer. Request a multi-product quotation in minutes.",
    url: siteOrigin,
  },
  robots: { index: true, follow: true },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, content] = await Promise.all([
    getCurrentUser(),
    getContent().catch(() => CONTENT_DEFAULTS),
  ]);

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-white">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-900"
        >
          Skip to content
        </a>
        <SiteHeader
          user={user}
          announcement={content.announcement}
          salesEmail={content.sales_email}
          phone={content.sales_phone_us}
        />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter content={content} />
      </body>
    </html>
  );
}
