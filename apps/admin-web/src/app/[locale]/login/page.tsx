"use client"

import React, { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuthStore } from "../../../infrastructure/store/auth-store"
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent, 
  Button 
} from "@smartflexi/shared-design-system"

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get("redirect") || "/en/dashboard"
  const { setAuth } = useAuthStore()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const authUrl =
        process.env.NEXT_PUBLIC_AUTH_SERVICE_URL || "http://localhost:3001"
      const res = await fetch(`${authUrl}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.message || "Invalid credentials")
      }

      const { accessToken, refreshToken, user } = json.data || json
      setAuth(accessToken, refreshToken, user)
      router.replace(redirect)
    } catch (err: any) {
      setError(err.message || "Login failed. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900 font-sans relative overflow-hidden">
      {/* Decorative background accents */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-blue-50/60 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] rounded-full bg-indigo-50/50 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4">
        {/* Logo / Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-600 shadow-md shadow-blue-600/20 mb-4">
            <span className="text-white font-black text-lg select-none">S</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Smartflexi <span className="text-blue-600 font-semibold text-sm align-super">PMS</span>
          </h1>
          <p className="text-slate-500 text-xs mt-1.5 font-medium">
            Property Management System & Admin Console
          </p>
        </div>

        {/* Card Component from Design System */}
        <Card className="border border-slate-200/80 bg-white shadow-xl shadow-slate-100 rounded-2xl overflow-hidden">
          <CardHeader className="space-y-1 p-6 pb-4">
            <CardTitle className="text-xl font-bold text-slate-900">Sign In</CardTitle>
            <CardDescription className="text-slate-500 text-xs">
              Enter your credentials to access your PMS dashboard.
            </CardDescription>
          </CardHeader>
          
          <CardContent className="p-6 pt-0">
            <form onSubmit={handleSubmit} id="login-form" className="space-y-4">
              {/* Email */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="text-xs font-semibold text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@smartflexi.com"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-slate-900 placeholder-slate-400 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all text-sm font-medium"
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Password
                  </label>
                </div>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-slate-900 placeholder-slate-400 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all text-sm font-medium"
                />
              </div>

              {/* Error Message */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-100 text-rose-600 text-xs font-semibold"
                >
                  <svg
                    className="w-4 h-4 mt-0.5 shrink-0 text-rose-500"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {/* Submit Button from Design System */}
              <Button
                id="login-submit"
                type="submit"
                disabled={loading}
                className="w-full justify-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm shadow-md shadow-blue-600/10 transition-colors"
              >
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Footer info */}
        <p className="text-center text-[10px] text-slate-400 font-semibold mt-8">
          Smartflexi PMS Console © {new Date().getFullYear()} — All rights reserved.
        </p>
      </div>
    </div>
  )
}
