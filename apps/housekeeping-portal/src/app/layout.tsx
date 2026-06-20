import React from "react"
import "./globals.css"

export const metadata = {
  title: "Smartflexi Housekeeping Portal",
  description: "Live Housekeeping & Room Status Sync",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
