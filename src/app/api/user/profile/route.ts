import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

/**
 * GET /api/user/profile
 * Fetch user profile information
 */
export async function GET() {
  try {
    const user = await prisma.user.findFirst({
      select: {
        id: true,
        name: true,
        email: true,
        timezone: true,
        password: true, // To check if password is set
        createdAt: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      user: {
        ...user,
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

    // Get current user (single-user mode)
    const currentUser = await prisma.user.findFirst()

    if (!currentUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      )
    }

    // Check if email is being changed to one that's already taken
    if (email !== currentUser.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email },
      })

      if (existingUser && existingUser.id !== currentUser.id) {
        return NextResponse.json(
          { error: "Email already in use" },
          { status: 400 }
        )
      }
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: currentUser.id },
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
