import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/300.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/pinyon-script/400.css";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/instrument-sans";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "FREKVNCY — Find your frequency", template: "%s — FREKVNCY" },
  description: "Offline nights from Lucknow. House parties, sunset sessions and a road trip into the hills for New Year's Eve.",
  icons: { icon: "/brand/logo-mark.png" },
  openGraph: { images: ["/brand/og.png"] },
};

export const viewport: Viewport = { themeColor: "#1c0309" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
