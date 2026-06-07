import type React from "react"
import type { Metadata } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import { AuthProvider } from "@/hooks/use-auth"
import { RealtimeProvider } from "@/hooks/use-realtime"
import "./globals.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-geist-sans" })
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

export const metadata: Metadata = {
  title: "LifeLink - Blood Donation Platform",
  description:
    "Connect blood donors and recipients instantly with real-time location tracking and emergency notifications.",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className={`font-sans`}>
        <AuthProvider>
          <RealtimeProvider>
            <Suspense fallback={null}>{children}</Suspense>
          </RealtimeProvider>
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  )
}
