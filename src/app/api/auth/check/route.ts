import { NextResponse } from "next/server"
import { getSessionUser } from "@/lib/session"

/**
 * GET /api/auth/check
 * Check if user is authenticated by validating session
 */
export async function GET() {
  try {
    const user = await getSessionUser()

    return NextResponse.json({
      authenticated: !!user,
      user: user ? {
        id: user.id,
        email: user.email,
        name: user.name,
      } : null,
    })
  } catch (error) {
    console.error("Auth check error:", error)
    return NextResponse.json(
      { authenticated: false, user: null },
      { status: 500 }
    )
  }
}
