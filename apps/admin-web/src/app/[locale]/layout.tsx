import React from "react"
import { getMessages } from "next-intl/server"
import Providers from "./providers"
import "../globals.css"

export const metadata = {
  title: "Stayflexi Admin Web Platform",
  description: "Enterprise Multi-Tenant Hotel Management PMS Console",
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const messages = await getMessages()

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body>
        <Providers locale={locale} messages={messages}>
          {children}
        </Providers>
      </body>
    </html>
  )
}
