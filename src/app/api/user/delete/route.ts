import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { composio } from "@/lib/composio-client"

/**
 * DELETE /api/user/delete
 * Permanently delete user account and all associated data
 */
export async function DELETE() {
  try {
    // Get user with Composio connections (single-user mode)
    const user = await prisma.user.findFirst({
      include: {
        composioConnections: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      )
    }

    // Delete Composio connections from external service
    // Continue even if external cleanup fails (graceful degradation)
    for (const connection of user.composioConnections) {
      try {
        console.log(`Deleting Composio connection: ${connection.connectionId}`)
        await composio.connectedAccounts.delete(connection.connectionId)
        console.log(`Successfully deleted Composio connection: ${connection.connectionId}`)
      } catch (composioError) {
        console.error('Failed to delete from Composio:', composioError)
        // Continue - don't block account deletion on external service failure
      }
    }

    // Delete user from database (cascades to all related data)
    // This will automatically delete:
    // - CalendarConnections
    // - Events
    // - ComposioConnections
    // - ComposioCalendars
    // - ComposioCalendarEvents
    // - BookingLinks
    // - Bookings
    await prisma.user.delete({
      where: { id: user.id },
    })

    console.log(`User ${user.id} (${user.email}) successfully deleted`)

    // Clear authentication cookie
    const response = NextResponse.json({
      success: true,
      message: "Account deleted successfully",
    })

    response.cookies.set("setup_complete", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    })

    return response
  } catch (error: any) {
    console.error('Account deletion error:', error)
    return NextResponse.json(
      { error: error.message || "Failed to delete account" },
      { status: 500 }
    )
  }
}
