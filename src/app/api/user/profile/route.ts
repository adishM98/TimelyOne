import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAuth, isAuthError } from "@/lib/api-auth"

/**
 * GET /api/user/profile
 * Fetch user profile information
 */
export async function GET() {
  try {
    const userOrError = await requireAuth()
    if (isAuthError(userOrError)) return userOrError
    const user = userOrError

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        timezone: user.timezone,
        createdAt: user.createdAt,
        hasPassword: !!user.password, // Boolean flag instead of hash
        password: undefined, // Don't send password hash to client
      },
    })
  } catch (error) {
    console.error("Get profile error:", error)
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/user/profile
 * Update user profile information (name, email, timezone)
 */
export async function PATCH(request: Request) {
  try {
    const userOrError = await requireAuth()
    if (isAuthError(userOrError)) return userOrError
    const user = userOrError

    const body = await request.json()
    const { name, email, timezone } = body

    // Validation
    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required" },
        { status: 400 }
      )
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      )
    }

    // Check if email is being changed to one that's already taken
    if (email !== user.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email },
      })

      if (existingUser && existingUser.id !== user.id) {
        return NextResponse.json(
          { error: "Email already in use" },
          { status: 400 }
        )
      }
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        name,
        email,
        timezone: timezone || "UTC",
      },
      select: {
        id: true,
        name: true,
        email: true,
        timezone: true,
        password: true,
        createdAt: true,
      },
    })

    return NextResponse.json({
      success: true,
      user: {
        ...updatedUser,
        hasPassword: !!updatedUser.password,
        password: undefined,
      },
    })
  } catch (error) {
    console.error("Update profile error:", error)
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    )
  }
}
