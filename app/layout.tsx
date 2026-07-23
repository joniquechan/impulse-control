import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { RootProviders } from "@/components/layout/root-providers";
import { getProfile } from "@/lib/data";
import "./globals.css";

const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
});

const body = Source_Sans_3({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Impulse Control",
  description:
    "Save money by tracking the purchases you didn’t make. A rewarding piggy bank for resisted impulses.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const profile = await getProfile();
  const defaultTheme = profile?.theme ?? "system";

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${display.variable} ${body.variable} min-h-screen antialiased`}>
        <RootProviders defaultTheme={defaultTheme}>{children}</RootProviders>
      </body>
    </html>
  );
}
