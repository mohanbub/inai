import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Tamil, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/components/i18n-provider";
import { Toaster } from "@/components/ui/sonner";
import { dictionaries, getLocale } from "@/lib/i18n";

const bodyFont = Geist({ variable: "--font-body", subsets: ["latin"] });
const displayFont = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});
const codeFont = Geist_Mono({ variable: "--font-code", subsets: ["latin"] });
// Tamil glyph coverage for the தமிழ் interface; only used as fallback.
const tamilFont = Noto_Sans_Tamil({
  variable: "--font-tamil",
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
});

const title = "ANNAI — Technology for Community. Impact for Everyone.";
const description =
  "ANNAI connects people who need community assistance with individuals and organisations ready to support them across Tamil Nadu — with verified initiatives and a public record of every contribution.";

export const metadata: Metadata = {
  title: { default: title, template: "%s · ANNAI" },
  description,
  applicationName: "ANNAI",
  keywords: [
    "ANNAI",
    "community support",
    "Tamil Nadu",
    "Tiruvannamalai",
    "social enterprise",
    "transparent giving",
    "NGO",
  ],
  openGraph: {
    title,
    description,
    siteName: "ANNAI",
    type: "website",
    locale: "en_IN",
  },
  twitter: { card: "summary", title, description },
};

export const viewport: Viewport = {
  themeColor: "#123B56",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={`${bodyFont.variable} ${displayFont.variable} ${codeFont.variable} ${tamilFont.variable} h-full bg-background antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale} dict={dictionaries[locale]}>
          {children}
        </I18nProvider>
        <Toaster theme="light" position="top-center" richColors />
      </body>
    </html>
  );
}
