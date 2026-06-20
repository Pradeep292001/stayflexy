import React from "react"
import { getMessages } from "next-intl/server"
import Providers from "./providers"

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
    <Providers locale={locale} messages={messages}>
      {children}
    </Providers>
  )
}
