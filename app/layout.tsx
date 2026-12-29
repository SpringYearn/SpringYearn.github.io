import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { SiteLanguageProvider } from "./site-language";
import { SiteHeader } from "./header-controls";
import { SiteCursor } from "./site-cursor";
import { ScrollPanels } from "./scroll-panels";
import { PageMotion } from "./page-motion";
import { SmoothScroll } from "./smooth-scroll";
import "./globals.css";
import "./editorial.css";
import "./interactions.css";
import "./page-motion.css";

const siteOrigin =
  process.env.GITHUB_PAGES === "1"
    ? "https://springyearn.github.io"
    : "https://springyearn-portfolio.springyearn.chatgpt.site";

const googleFonts = "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&family=Syne:wght@400..800&display=swap";
const fontshare = "https://api.fontshare.com/v2/css?f%5B%5D=satoshi@300,400,500,700,900&display=swap";

// Preload the providers in parallel, but never hold up parsing, hydration or
// the reel while waiting for a third party. Keep normal CSS for no-script visits.
const fontStyles = [googleFonts, fontshare];
const loadFonts = `(() => {
  for (const href of ${JSON.stringify(fontStyles)}) {
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = href;
    document.head.append(sheet);
  }
  try {
    if (localStorage.getItem("springyearn:language") !== "zh") return;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "font";
    link.type = "font/woff2";
    link.crossOrigin = "anonymous";
    link.href = "/fonts/noto-sans-tc.woff2";
    document.head.append(link);
  } catch {}
})();`;

const shareTitle = "SpringYearn — Visual Artist & Editor";
const shareDescription = "Editing, motion design, drawing, graphic design and 3D, made in Taiwan.";
const shareCover = {
  url: `${siteOrigin}/share/home-cover.png`,
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "SpringYearn — Visual Artist & Editor // Taiwan.",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: "SpringYearn",
  description:
    "SpringYearn’s portfolio: editing, motion, drawing, graphic design and 3D, made in Taiwan.",
  openGraph: {
    title: shareTitle,
    description: shareDescription,
    type: "website",
    locale: "en_US",
    alternateLocale: ["zh_TW","zh_CN","ja_JP","ko_KR","ru_RU","vi_VN"],
    images: [shareCover],
  },
  twitter: {
    card: "summary_large_image",
    title: shareTitle,
    description: shareDescription,
    images: [shareCover],
  },
  icons: {
    icon: [{ url: "/logo.png", type: "image/png" }],
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="preload" as="font" type="font/woff2" href="/fonts/syne.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/display-g.woff2" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="anonymous" />
        {fontStyles.map(href => <link key={href} rel="preload" as="style" href={href} />)}
        <script dangerouslySetInnerHTML={{ __html: loadFonts }} />
        <noscript>{fontStyles.map(href => <link key={href} rel="stylesheet" href={href} />)}</noscript>
      </head>
      <body>
        <ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem={false}
          storageKey="springyearn:theme" themes={["dark", "light"]}>
          <SiteLanguageProvider>
            <PageMotion />
            <SiteCursor />
            <SmoothScroll />
            <ScrollPanels />
            <SiteHeader />
            {children}
          </SiteLanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
