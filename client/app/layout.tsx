import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Inter, Caveat, Ma_Shan_Zheng } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { AuthProvider } from "@/lib/auth-context";
const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  weight: ["400", "700"],
});

const maShanZheng = Ma_Shan_Zheng({
  subsets: ["latin"],
  variable: "--font-mashan",
  weight: "400",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Chinese Hub 04 — Digital Menu & Ordering",
  description:
    "Scan table QR code to browse our delicious Chinese delicacies, order to your table, and track live status.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        inter.variable,
        caveat.variable,
        maShanZheng.variable,
        "font-sans"
      )}
    >
      <head>
        <link rel="apple-touch-icon" href="/globe.svg" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});}`,
          }}
        />
      </body>
    </html>
  );
}
