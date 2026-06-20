import React from "react"
import "./globals.css"

export const metadata = {
  title: "Smartflexi Corporate Booking Portal",
  description: "B2B negotiated rates and corporate employee travels",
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
