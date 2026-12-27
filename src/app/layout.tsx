import type { Metadata } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import { Toaster } from "sonner";
import { DemoBanner } from "@/components/layout/demo-banner";
import { brand } from "@/lib/brand";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${brand.name} — Healthcare marketplace for clinics and professionals`,
    template: `%s · ${brand.name}`,
  },
  description: brand.description,
  robots: { index: true, follow: true },
  openGraph: {
    title: `${brand.name} — Healthcare marketplace for clinics and professionals`,
    description: brand.description,
    type: "website",
    locale: "en_PK",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${instrument.variable} h-full antialiased`}
    >
      <head>
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className="min-h-full flex flex-col bg-[#FAFBFA] text-[#142D36]">
        <DemoBanner />
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
