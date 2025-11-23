import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/auth"

export async function POST(request: Request) {
  try {
    // Check if setup is already complete
    const existingUser = await prisma.user.findFirst()

    if (existingUser) {
      return NextResponse.json(
        { error: "Setup already complete" },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { name, email, password } = body

    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required" },
        { status: 400 }
      )
    }

    // Hash password if provided
    let hashedPassword: string | undefined
    if (password) {
      hashedPassword = await hashPassword(password)
    }

    // Create the single user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    })

    // Set cookie to indicate setup is complete
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    })

    response.cookies.set("setup_complete", "true", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365, // 1 year
    })

    return response
  } catch (error) {
    console.error("Setup error:", error)
    return NextResponse.json(
      { error: "Failed to complete setup" },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const user = await prisma.user.findFirst()

    return NextResponse.json({
      setupComplete: !!user,
      user: user ? {
        id: user.id,
        name: user.name,
        email: user.email,
      } : null
    })
  } catch (error) {
    console.error("Setup check error:", error)
    return NextResponse.json(
      { error: "Failed to check setup status" },
      { status: 500 }
    )
  }
}
