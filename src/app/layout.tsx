import type { Metadata } from "next";
import localFont from "next/font/local";
import { StoreProvider } from "@/components/layout/store-provider";
import "./globals.css";

const calSans = localFont({
  src: "../../node_modules/@fontsource/cal-sans/files/cal-sans-latin-400-normal.woff2",
  variable: "--font-display",
  weight: "400",
  display: "swap",
});

const inter = localFont({
  src: [
    { path: "../../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "PayScope", template: "%s · PayScope" },
  description: "Understand what you earn, where it goes, and what it could become.",
};

const themeScript = `(function(){try{var raw=localStorage.getItem("payscope");var theme=raw&&JSON.parse(raw).state.theme;var dark=theme==="dark"||((theme==="system"||!theme)&&matchMedia("(prefers-color-scheme: dark)").matches);if(theme==="light")dark=false;document.documentElement.classList.toggle("dark",dark);document.documentElement.style.colorScheme=dark?"dark":"light";}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${calSans.variable} ${inter.variable}`}>
        <a className="sr-only" href="#content">Skip to content</a>
        <StoreProvider>
          <div id="content">{children}</div>
        </StoreProvider>
      </body>
    </html>
  );
}
