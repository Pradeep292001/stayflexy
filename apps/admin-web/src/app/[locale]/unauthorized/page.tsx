import React from "react"
import Link from "next/link"

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-500/10 border border-red-500/20 mb-6">
          <svg
            className="w-10 h-10 text-red-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
            />
          </svg>
        </div>
        <h1 className="text-4xl font-bold text-white mb-2">403</h1>
        <p className="text-xl font-semibold text-slate-300 mb-2">
          Access Denied
        </p>
        <p className="text-slate-500 text-sm mb-8 max-w-sm mx-auto">
          You don&apos;t have permission to access this resource. Contact your
          administrator if you think this is a mistake.
        </p>
        <Link
          href="/en/dashboard"
          id="unauthorized-back-link"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
        >
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
