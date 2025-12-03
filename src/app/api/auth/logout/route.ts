import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { deleteSession, clearSessionCookie } from "@/lib/session"

/**
 * POST /api/auth/logout
 * Clear authentication cookies and logout
 */
export async function POST() {
  try {
    const cookieStore = await cookies()
    const sessionToken = cookieStore.get("session_id")?.value

    // Delete session from database if it exists
    if (sessionToken) {
      await deleteSession(sessionToken)
    }

    const response = NextResponse.json({
      success: true,
      message: "Logged out successfully",
    })

    // Clear the session cookie
    await clearSessionCookie()

    return response
  } catch (error) {
    console.error("Logout error:", error)
    return NextResponse.json(
      { error: "Failed to logout" },
      { status: 500 }
    )
  }
}
