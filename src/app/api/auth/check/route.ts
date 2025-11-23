import { NextResponse } from "next/server"
import { cookies } from "next/headers"

/**
 * GET /api/auth/check
 * Check if user is authenticated by verifying httpOnly cookie
 */
export async function GET() {
  try {
    const cookieStore = await cookies()
    const setupComplete = cookieStore.get("setup_complete")

    return NextResponse.json({
      authenticated: !!setupComplete?.value
    })
  } catch (error) {
    console.error("Auth check error:", error)
    return NextResponse.json(
      { authenticated: false },
      { status: 500 }
    )
  }
}
