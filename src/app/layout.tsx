import type React from "react"
import type { Metadata, Viewport } from "next"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/contexts/auth-context"
import { Toaster } from "@/components/ui/sonner"
import { MainContextProvider } from "@/contexts/app-context"
import { ConfirmProvider } from "@/components/system/confirm-provider"
import { PwaRegister } from "@/components/system/pwa-register"

export const metadata: Metadata = {
  title: "Personal Management System",
  description: "Your personal life command center - manage projects, finances, habits, and learning all in one place",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PMS",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8fa" },
    { media: "(prefers-color-scheme: dark)", color: "#17191f" },
  ],
}



export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {

  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head></head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <MainContextProvider>
              <ConfirmProvider>
                {children}
              </ConfirmProvider>
            </MainContextProvider>
            <Toaster expand visibleToasts={5} duration={3000} swipeDirections={["left", "right"]} />
            <PwaRegister />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}