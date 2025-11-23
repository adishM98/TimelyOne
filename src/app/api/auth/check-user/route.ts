import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

/**
 * POST /api/auth/check-user
 * Check if user exists and whether password is required
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email } = body

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      )
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        email: true,
        password: true,
      },
    })

    if (!user) {
      return NextResponse.json({
        exists: false,
        requiresPassword: false,
      })
    }

    return NextResponse.json({
      exists: true,
      requiresPassword: !!user.password,
    })
  } catch (error) {
    console.error("Check user error:", error)
    return NextResponse.json(
      { error: "Failed to check user" },
      { status: 500 }
    )
  }
}
