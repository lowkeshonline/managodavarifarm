import type { Metadata, Viewport } from "next";
import { Fraunces, Mandali, Manrope } from "next/font/google";
import { getI18n } from "@/lib/i18n/server";
import "./globals.css";

const displayFont = Fraunces({
  subsets: ["latin"],
  variable: "--font-display-latin",
  display: "swap",
});

const bodyFont = Manrope({
  subsets: ["latin"],
  variable: "--font-body-latin",
  display: "swap",
});

const teluguFont = Mandali({
  subsets: ["telugu"],
  weight: "400",
  variable: "--font-telugu",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: {
      default: t.meta.defaultTitle,
      template: t.meta.titleTemplate,
    },
    description: t.meta.description,
    applicationName: t.meta.applicationName,
    keywords: t.meta.keywords,
    openGraph: {
      title: t.meta.ogTitle,
      description: t.meta.ogDescription,
      type: "website",
      locale: t.meta.ogLocale,
      siteName: t.meta.siteName,
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1e4d2b",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { locale } = await getI18n();
  return (
    <html
      lang={locale}
      className={`${displayFont.variable} ${bodyFont.variable} ${teluguFont.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
