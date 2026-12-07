import type { Metadata, Viewport } from "next";
import { AppProviders } from "@/components/providers/app-providers";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "AI Personal Photography Coach | See Your Style. Capture Your Story.",
    template: "%s | AI Personal Photography Coach",
  },
  description:
    "A privacy-first real-time AI photography coach—not a chatbot. Get posing, lighting, framing, and camera-angle guidance with zero server image storage.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: "AI Personal Photography Coach",
    description:
      "See Your Style. Capture Your Story. Real-time on-device vision + Gemini coaching.",
    type: "website",
    images: [
      {
        url: "/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "AI Personal Photography Coach viewfinder over golden-hour portrait",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Personal Photography Coach",
    description: "Real-time posing, lighting, and framing guidance right inside your viewfinder.",
    images: ["/images/og-image.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased selection:bg-[var(--accent-violet)] selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-xl focus:bg-[var(--accent-violet)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <div className="aurora-bg" aria-hidden="true" />
        <div className="film-grain" aria-hidden="true" />
        <AppProviders>
          <ErrorBoundary>{children}</ErrorBoundary>
        </AppProviders>
      </body>
    </html>
  );
}
