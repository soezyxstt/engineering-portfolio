import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Newsreader } from "next/font/google";
import { ViewTransitions } from "next-view-transitions";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ScrollEffects } from "@/components/ui/ScrollEffects";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://adihnursyam.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Adi Haditya Nursyam | Software Engineer & Founder",
    template: "%s | Adi Haditya Nursyam",
  },
  description:
    "Portfolio of Adi Haditya Nursyam, a software engineer and founder building full-stack products, AI-enabled learning systems, robotics, and engineering software.",
  keywords: [
    "Adi Haditya Nursyam",
    "robotics engineer",
    "software engineer",
    "full-stack engineer",
    "AI product engineer",
    "backend engineer",
    "mechanical engineer",
    "SCARA robot",
    "embedded systems",
    "Indonesia",
  ],
  alternates: { canonical: "/" },
  icons: {
    icon: [
      { url: "/brand/ahn-favicon-16-optical.png", sizes: "16x16", type: "image/png" },
      { url: "/brand/ahn-favicon-32-optical.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/ahn-favicon-48.png", sizes: "48x48", type: "image/png" },
    ],
    apple: [{ url: "/brand/ahn-apple-touch-180.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Adi Haditya Nursyam | Software Engineer & Founder",
    description: "Full-stack products and AI-enabled systems, grounded in mechanical engineering and robotics.",
    url: siteUrl,
    siteName: "Adi Haditya Nursyam",
    type: "website",
    locale: "en_US",
    images: [{ url: "/brand/ahn-og.png", width: 1200, height: 630, alt: "Adi Haditya Nursyam" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Adi Haditya Nursyam | Software Engineer & Founder",
    description: "I build full-stack products and AI-enabled systems across digital and physical layers.",
    images: ["/brand/ahn-og.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#111310" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Adi Haditya Nursyam",
    jobTitle: "Software Engineer and Founder",
    alumniOf: { "@type": "CollegeOrUniversity", name: "Institut Teknologi Bandung" },
    sameAs: ["https://github.com/soezyxstt", "https://www.linkedin.com/in/adihnursyam/"],
    url: siteUrl,
  };

  return (
    <ViewTransitions>
      <html
        lang="en"
        className={`${instrumentSans.variable} ${newsreader.variable}`}
        suppressHydrationWarning
      >
        <head>
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){try{var t=localStorage.getItem("portfolio-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t}}catch(e){}})();`,
            }}
          />
        </head>
        <body>
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <Header />
          <ScrollEffects>{children}</ScrollEffects>
          <Footer />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />
        </body>
        <GoogleAnalytics gaId="G-T7KEWHLD9S" />
      </html>
    </ViewTransitions>
  );
}
