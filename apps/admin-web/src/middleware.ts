import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

const handleI18nRouting = createMiddleware(routing)

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // 1. Skip auth checks for static assets and API routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  // 2. Auth Route Guards & JWT Extraction
  const accessToken = request.cookies.get('accessToken')?.value
  const refreshToken = request.cookies.get('refreshToken')?.value
  const userRole = request.cookies.get('userRole')?.value // e.g., "HOTEL_OPERATOR", "MANAGER", "HOUSEKEEPER"
  
  // Strip locale prefixes to evaluate path targeting
  const pathWithoutLocale = pathname.replace(/^\/(en|es|fr|de|ar)/, '') || '/'
  
  const isAuthRoute = pathWithoutLocale.startsWith('/login') || pathWithoutLocale.startsWith('/register')
  const isProtectedRoute = pathWithoutLocale.startsWith('/dashboard') || pathWithoutLocale.startsWith('/settings') || pathWithoutLocale === '/'

  if (isProtectedRoute) {
    // If no tokens are found, redirect to login page
    if (!accessToken && !refreshToken) {
      const loginUrl = new URL('/en/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }

    // Role-based Access Control (RBAC) Guard
    if (userRole === 'HOUSEKEEPER') {
      const forbiddenUrl = new URL('/en/unauthorized', request.url)
      return NextResponse.redirect(forbiddenUrl)
    }
  }

  if (isAuthRoute && accessToken) {
    // Already logged in, redirect to dashboard
    return NextResponse.redirect(new URL('/en/dashboard', request.url))
  }

  // 3. Apply next-intl routing middleware
  return handleI18nRouting(request)
}

export const config = {
  matcher: ['/((?!_next|api|.*\\.).*)']
}
