import React from "react"
import "./globals.css"

export const metadata = {
  title: "Smartflexi Admin Web Platform",
  description: "Enterprise Multi-Tenant Hotel Management PMS Console",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html suppressHydrationWarning>
      <body>
        {children}
      </body>
    </html>
  )
}

