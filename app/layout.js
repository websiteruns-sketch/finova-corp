import "./globals.css";
import { GeistMono } from "geist/font/mono";
import { Inter, Playfair_Display } from "next/font/google";
import Script from "next/script";
import { BankProvider } from "@/lib/store";
import { AppGate } from "@/components/AppGate";
import { RouteProgress } from "@/components/RouteProgress";
import { ChatWidget } from "@/components/ChatWidget";
import { ThemeProvider, THEME_INIT_SCRIPT } from "@/lib/theme";
import { LanguageProvider } from "@/lib/language";

// Variable font — "Inter Display" is Inter's larger-optical-size variant,
// exposed via the opsz axis. Loading the variable file gives us both.
const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-sans-main",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata = {
  title: "Finova Corp — Building Strength Together",
  description: "Personal, business and corporate banking. Federally insured by NCUA. Over 80 years of service.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#1d4ed8",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${GeistMono.variable} ${playfair.variable}`} suppressHydrationWarning>
      <body>
        {/* Sets the dark/light class before first paint — avoids a flash.
            beforeInteractive makes Next.js hoist and run this ahead of
            hydration, injected into the document head at build/runtime. */}
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <ThemeProvider>
          <BankProvider>
            <LanguageProvider>
              <RouteProgress />
              <AppGate>{children}</AppGate>
              {/* Sits outside AppGate so the launcher is there for visitors and
                  signed-out users too — it hides itself on the admin console. */}
              <ChatWidget />
            </LanguageProvider>
          </BankProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
