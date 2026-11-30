import type { Metadata } from "next";
import { Space_Grotesk, Space_Mono } from "next/font/google";
import { themeBootScript } from "@/lib/theme";
import "./globals.css";

const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"] });
const mono = Space_Mono({ variable: "--font-mono-face", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "Pepper",
  description: "Everyday remote work companion",
};

/**
 * The theme is applied by an inline script (reads the theme cookie before
 * first paint) so the layout stays static under Cache Components.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${grotesk.variable} ${mono.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
