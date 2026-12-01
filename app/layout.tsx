import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

/* Customer UI — Plus Jakarta Sans (paper theme) */
const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
  display: "swap",
});

/* Admin UI — liquid-glass theme (DM Sans body, Manrope headings) */
const dmSans = localFont({
  src: "./fonts/dm-sans-latin.woff2",
  variable: "--font-dm-sans",
  weight: "100 1000",
  display: "swap",
});

const manrope = localFont({
  src: "./fonts/manrope-latin.woff2",
  variable: "--font-manrope",
  weight: "200 800",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Menu Pesanan | Dayana Tomyam & Western",
  description:
    "Menu pesanan meja Dayana Tomyam & Western. Pilih lauk, minuman dan pencuci mulut dengan mudah.",
  icons: {
    icon: "/dayana-tomyam-bowl-logo.png",
    apple: "/dayana-tomyam-bowl-logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fffaf1",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ms"
      className={`${jakarta.variable} ${dmSans.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-text">
        {children}
      </body>
    </html>
  );
}
