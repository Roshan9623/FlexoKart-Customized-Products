import { Sora, DM_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { SettingsProvider } from "@/context/SettingsContext";
import { AlertProvider } from "@/context/AlertContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AnnouncementBar from "@/components/AnnouncementBar";
import LiveBroadcastListener from "@/components/LiveBroadcastListener";
import VisitTracker from "@/components/VisitTracker";
import WhatsAppButton from "@/components/WhatsAppButton";
import MobileTabBar from "@/components/MobileTabBar";
import { Toaster } from "react-hot-toast";
import Script from "next/script";

const sora = Sora({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const dmSans = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";

// Layout-level settings (favicon, title, theme, pixel) cached for 30s so
// every page stays fast.
const getLayoutSettings = unstable_cache(
  async () => {
    try {
      await connectDB();
      return JSON.parse(JSON.stringify(await getPublicSettings()));
    } catch {
      return null;
    }
  },
  ["layout-settings"],
  { revalidate: 30 }
);

export async function generateMetadata() {
  const s = await getLayoutSettings();
  const name = s?.siteName || "Flexo Kart";
  return {
    title: `${name} — ${s?.tagline || "B2B Wholesale Marketplace"}`,
    description: `${name}: bulk orders, customized gifts and everyday products with volume pricing and fast dispatch across India.`,
    icons: s?.faviconUrl ? { icon: s.faviconUrl, shortcut: s.faviconUrl, apple: s.faviconUrl } : undefined,
  };
}

export default async function RootLayout({ children }) {
  const s = await getLayoutSettings();
  const defaultTheme = s?.theme?.defaultTheme || "light";
  const pixelId = (s?.metaPixelId || "").replace(/[^0-9]/g, "");
  const themeInit = `try{var t=localStorage.getItem("fk_theme");if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}`;
  return (
    <html lang="en" data-theme={defaultTheme} suppressHydrationWarning className={`${sora.variable} ${dmSans.variable} h-full`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--paper)] text-[var(--ink)] antialiased">
        {pixelId && (
          <Script
            id="meta-pixel"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');`,
            }}
          />
        )}
        <LanguageProvider>
          <SettingsProvider>
            <AlertProvider>
              <CartProvider>
                <VisitTracker />
                <AnnouncementBar />
                <Header />
                <main className="flex-1">{children}</main>
                <Footer />
                <LiveBroadcastListener />
                <WhatsAppButton />
                  <MobileTabBar />
                <Toaster position="top-center" />
              </CartProvider>
            </AlertProvider>
          </SettingsProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
