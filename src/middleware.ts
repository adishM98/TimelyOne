import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Paths that don't require authentication check
const PUBLIC_PATHS = ["/setup", "/login", "/book", "/api", "/_next", "/favicon.ico"]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip middleware for public paths
  if (PUBLIC_PATHS.some((path) => pathname.startsWith(path))) {
    return NextResponse.next()
  }

  // Check for setup completion cookie
  const setupComplete = request.cookies.get("setup_complete")

  // If no cookie, allow through (layout will handle redirect)
  // This avoids edge runtime database limitations
  if (!setupComplete) {
    // Just pass through - the layout will check the database
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
