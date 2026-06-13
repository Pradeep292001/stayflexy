"use client"

import React from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"

export default function Breadcrumbs() {
  const pathname = usePathname() || ""

  // Split path and remove empty entries and locale prefixes (en, es, fr, de, ar)
  const segments = pathname
    .split("/")
    .filter((seg) => seg && !["en", "es", "fr", "de", "ar"].includes(seg))

  // Map segments to friendly labels
  const formatLabel = (segment: string) => {
    // Replace hyphens or underscores, capitalize words
    const label = segment.replace(/[-_]/g, " ")
    return label.charAt(0).toUpperCase() + label.slice(1)
  }

  if (segments.length === 0) {
    return (
      <nav aria-label="Breadcrumb" className="flex">
        <ol className="flex items-center space-x-2">
          <li>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">PMS Admin Console</span>
          </li>
        </ol>
      </nav>
    )
  }

  return (
    <nav aria-label="Breadcrumb" className="flex">
      <ol className="flex items-center space-x-1.5 md:space-x-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        <li>
          <Link href="/en/dashboard" className="hover:text-blue-500 transition-colors">
            Home
          </Link>
        </li>
        {segments.map((segment, index) => {
          const isLast = index === segments.length - 1
          const href = `/en/${segments.slice(0, index + 1).join("/")}`

          return (
            <li key={segment} className="flex items-center">
              <svg className="w-3 h-3 text-slate-400 mx-1.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
              {isLast ? (
                <span className="text-slate-800 dark:text-slate-100 font-semibold truncate max-w-[120px] md:max-w-none" aria-current="page">
                  {formatLabel(segment)}
                </span>
              ) : (
                <Link href={href} className="hover:text-blue-500 transition-colors truncate max-w-[120px]">
                  {formatLabel(segment)}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
