import type { Metadata } from "next";
import { getLocale } from "@/i18n";
import { I18nProvider } from "@/i18n/provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "INAI — Connecting People. Creating Impact.",
    template: "%s | INAI",
  },
  description:
    "INAI is a Tamil Nadu community support and social-impact platform connecting people who need support with volunteers, verified NGOs, and donors. Piloting in Tiruvannamalai.",
  icons: { icon: "/favicon.ico" },
  openGraph: {
    title: "INAI — Connecting People. Creating Impact.",
    description: "Community support and social impact across Tamil Nadu, starting in Tiruvannamalai.",
    type: "website",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className="flex min-h-screen flex-col">
        <I18nProvider initialLocale={locale}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
