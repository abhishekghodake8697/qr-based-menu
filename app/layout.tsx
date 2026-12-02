import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { getMenuBundle } from "@/lib/github/data";
import { buildThemeStyleText, resolveTheme } from "@/lib/theme";
import "./globals.css";

export const dynamic = "force-dynamic";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const bundle = await getMenuBundle();
  const name = bundle.restaurant.name || "Punjabi's Kitchen and Cafe";
  return {
    title: {
      default: `${name} | Digital Menu`,
      template: `%s | ${name}`,
    },
    description:
      bundle.restaurant.description ||
      `Explore the curated digital menu for ${name}.`,
  };
}

export async function generateViewport(): Promise<Viewport> {
  const bundle = await getMenuBundle();
  const theme = resolveTheme(bundle.restaurant.theme);
  return {
    width: "device-width",
    initialScale: 1,
    themeColor: theme.primaryColor,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const bundle = await getMenuBundle();
  const themeCss = buildThemeStyleText(bundle.restaurant.theme);

  return (
    <html
      lang="en"
      className={`${playfair.variable} ${plusJakarta.variable}`}
    >
      <head>
        <style
          id="site-theme-vars"
          dangerouslySetInnerHTML={{ __html: themeCss }}
        />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-primary/15 selection:text-primary">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
