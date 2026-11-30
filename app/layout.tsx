import type { Metadata } from "next";
import { DM_Sans, Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import { themeBootScript } from "@/lib/theme";
import "./globals.css";

const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
/** Wordmark only. */
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], weight: ["700"] });

export const metadata: Metadata = {
  title: "Pepper",
  description: "Everyday remote work companion",
};

/**
 * The theme is applied by an inline script (reads the theme cookie before
 * first paint) so the layout stays static under Cache Components.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  const fonts = [dmSans, geist, geistMono, spaceGrotesk].map((f) => f.variable).join(" ");
  return (
    <html lang="en" suppressHydrationWarning className={`${fonts} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
