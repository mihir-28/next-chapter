import type { Metadata, Viewport } from "next";
import { Inter, Literata } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { DatabaseProvider } from "@/context/DatabaseContext";
import AppShell from "@/components/AppShell";
import NativeApp from "@/components/NativeApp";
import PWARegistration from "@/components/PWARegistration";
import Toasts from "@/components/Toasts";
import { siteConfig } from "@/lib/siteConfig";
import { THEME_SCRIPT } from "@/lib/theme";

const literata = Literata({ subsets: ["latin", "latin-ext"], variable: "--font-literata", axes: ["opsz"] });
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });

export const metadata: Metadata = {
    metadataBase: new URL(siteConfig.url),
    title: {
        default: siteConfig.title,
        template: `%s | ${siteConfig.name}`,
    },
    description: siteConfig.description,
    keywords: [...siteConfig.keywords],
    authors: [{ name: "Mihir Nagda", url: siteConfig.socialLinks.website }],
    creator: "Mihir Nagda",
    manifest: "/manifest.json",
    icons: {
        icon: [
            { url: "/icon.svg", type: "image/svg+xml" },
            { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
            { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
            { url: "/favicon.ico" },
        ],
        apple: "/apple-touch-icon.png",
    },
    appleWebApp: {
        capable: true,
        statusBarStyle: "default",
        title: siteConfig.name,
    },
    openGraph: {
        type: "website",
        locale: siteConfig.locale,
        url: siteConfig.url,
        title: siteConfig.title,
        description: siteConfig.description,
        siteName: siteConfig.name,
        images: [
            {
                url: siteConfig.images.og,
                width: 1200,
                height: 630,
                alt: "Read. Review. Next chapter.",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: siteConfig.title,
        description: siteConfig.description,
        creator: "@kyayaar_mihir",
        images: [siteConfig.images.og],
    },
    robots: {
        index: true,
        follow: true,
    },
};

export const viewport: Viewport = {
    themeColor: "#1B0F2E",
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        // The theme script sets data-theme before React starts.
        <html lang="en" className={`${literata.variable} ${inter.variable} antialiased`} suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
            </head>
            <body>
                <AuthProvider>
                    <DatabaseProvider>
                        <NativeApp />
                        <AppShell>{children}</AppShell>
                    </DatabaseProvider>
                </AuthProvider>
                <PWARegistration />
                <Toasts />
            </body>
        </html>
    );
}
