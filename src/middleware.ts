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

  // Check for session cookie
  const sessionId = request.cookies.get("session_id")

  // If no cookie, allow through (SetupCheck component will handle redirect)
  // This avoids edge runtime database limitations
  if (!sessionId) {
    // Just pass through - SetupCheck component will check the database and session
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
