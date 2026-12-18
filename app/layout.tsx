import type { Metadata } from "next";
import { Inter, Roboto_Mono } from "next/font/google";
import Script from "next/script";
import { profile } from "@/lib/profile";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-inter",
});

const robotoMono = Roboto_Mono({
  subsets: ["latin"],
  variable: "--font-roboto-mono",
});
import { ThemeProvider } from "./components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Header } from "./components/header";
import { Footer } from "./components/footer";
import { FloatingControls } from "./components/floating-controls";

export const metadata: Metadata = {
  metadataBase: new URL(profile.url),
  title: profile.name,
  authors: [{ name: profile.name }],
  creator: profile.name,
  publisher: profile.name,
  robots: "index, follow",
  icons: {
    icon: { url: "/favicon.png", type: "image/png", sizes: "512x512" },
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="describedby" type="text/plain" href="/llms.txt" />
      </head>
      <body
        className={`${inter.variable} ${robotoMono.variable} font-sans antialiased`}
      >
        {process.env.NODE_ENV === "production" && (
          <Script
            id="umami-analytics"
            src="https://umami-xi-blond.vercel.app/script.js"
            strategy="afterInteractive"
            data-website-id="47f59a81-c771-4dab-8a06-8b29d8132563"
            data-domains="tommasolaterza.com,www.tommasolaterza.com"
            data-exclude-search="true"
            data-exclude-hash="true"
            data-do-not-track="true"
          />
        )}
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider>
            <div className="relative grid grid-rows-[auto_1fr_auto] items-center min-h-screen p-4 pt-20 pb-10 gap-16 sm:p-20 sm:pt-32 sm:pb-10 max-w-[830px] mx-auto">
              <FloatingControls />
              <Header />
              <main className="mb-8">{children}</main>
              <Footer />
            </div>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
