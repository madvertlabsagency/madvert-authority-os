import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { ToastProvider } from "@/components/client";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MADVERT Authority OS", template: "%s · Authority OS" },
  description: "Reputation Management & AI Brand Intelligence by MADVERT LABS. Build Trust. Expand Visibility. Own Your Authority.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#080d18", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get("mao-theme")?.value === "light" ? "light" : "dark";
  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:rounded focus:bg-blue focus:px-3 focus:py-2 focus:text-black">
          Skip to content
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
