import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Devanagari, Source_Serif_4 } from "next/font/google";

import { Providers } from "@/components/shared/Providers";
import { LOCALES } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Devanagari fallback for Hindi UI text (Geist has no Devanagari glyphs). */
const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Smart IFU Builder",
    template: "%s · Smart IFU Builder",
  },
  description:
    "Create compliant device instructions in minutes, not days. Guided IFU drafting aligned with India's Medical Devices Rules, 2017.",
};

const RootLayout = async ({ children }: LayoutProps<"/">) => {
  const locale = await getLocale();
  const htmlLang = LOCALES.find((option) => option.value === locale)?.htmlLang ?? "en-IN";

  return (
    <html
      lang={htmlLang}
      suppressHydrationWarning
      className={cn(geistSans.variable, geistMono.variable, notoDevanagari.variable, sourceSerif.variable, "h-full antialiased")}
    >
      <body className="flex min-h-full flex-col">
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
};

export default RootLayout;
