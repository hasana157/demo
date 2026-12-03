import "@fontsource-variable/inter";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { StoreProvider } from "@/lib/store";
import { BRAND, TAGLINE } from "@/lib/config";

export const metadata: Metadata = {
  title: { default: `${BRAND} - ${TAGLINE}`, template: `%s | ${BRAND}` },
  description: TAGLINE,
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
