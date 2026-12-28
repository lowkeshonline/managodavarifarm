import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";

const displayFont = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const bodyFont = Manrope({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Mana Godavari Farm | Fresh & Healthy Country Eggs",
    template: "%s | Mana Godavari Farm",
  },
  description:
    "Order farm-fresh, 100% natural country eggs from Mana Godavari Farm in Andhra Pradesh. Delivered to Rajahmundry, Kakinada and selected areas in Hyderabad. Simple UPI payment and no account needed.",
  applicationName: "Mana Godavari Farm",
  keywords: [
    "Mana Godavari Farm",
    "country eggs",
    "farm fresh eggs",
    "egg delivery Rajahmundry",
    "egg delivery Kakinada",
    "egg delivery Hyderabad",
    "Rajahmundry eggs",
    "natu kodi eggs",
  ],
  openGraph: {
    title: "Mana Godavari Farm | Fresh & Healthy Country Eggs",
    description:
      "Farm-fresh country eggs from our Godavari farm, delivered to Rajahmundry, Kakinada and selected areas in Hyderabad. Order online with UPI.",
    type: "website",
    locale: "en_IN",
    siteName: "Mana Godavari Farm",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1e4d2b",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
