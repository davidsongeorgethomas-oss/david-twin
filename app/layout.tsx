import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// The portfolio's own self-hosted faces, so the twin feels like part of the same site.
const archivo = localFont({
  src: "./fonts/Archivo-latin.woff2",
  variable: "--font-archivo",
  weight: "400 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

const mono = localFont({
  src: "./fonts/JetBrainsMono-latin.woff2",
  variable: "--font-jetbrains",
  weight: "500",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ask.davidsongeorgethomas.com"),
  title: "Ask David · AI twin of Davidson George Thomas",
  description:
    "Ask about Davidson George Thomas's experience, projects and skills. An AI twin that answers only from David's own approved notes, with sources.",
  robots: { index: true, follow: true },
  openGraph: {
    title: "Ask David",
    description: "An AI twin that answers questions about David's work, using only his own notes.",
    url: "https://ask.davidsongeorgethomas.com",
    siteName: "Ask David",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0808",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
