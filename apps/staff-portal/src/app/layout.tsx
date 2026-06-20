import React from "react"
import "./globals.css"

export const metadata = {
  title: "Smartflexi Staff Portal",
  description: "Front Desk & Room Check-in Management System",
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
