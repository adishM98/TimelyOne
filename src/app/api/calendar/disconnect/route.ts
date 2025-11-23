import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { composio } from '@/lib/composio-client';

export async function POST(req: NextRequest) {
  try {
    const { connectionId, force = false } = await req.json();

    if (!connectionId) {
      return NextResponse.json({
        error: 'Connection ID is required'
      }, { status: 400 });
    }

    // Get the connection to verify it exists
    const connection = await prisma.composioConnection.findUnique({
      where: { id: connectionId },
      include: {
        calendars: {
          include: {
            events: true,
            bookingLinks: {
              select: {
                id: true,
                title: true,
                slug: true,
                isActive: true
              }
            }
          }
        }
      }
    });

    if (!connection) {
      return NextResponse.json({
        error: 'Connection not found'
      }, { status: 404 });
    }

    // Check if any calendars have booking links
    const affectedBookingLinks = connection.calendars
      .flatMap(cal => cal.bookingLinks)
      .filter(link => link !== null);

    if (affectedBookingLinks.length > 0 && !force) {
      return NextResponse.json({
        error: 'This calendar connection has active booking links',
        requiresConfirmation: true,
        affectedBookingLinks: affectedBookingLinks.map(link => ({
          title: link.title,
          slug: link.slug,
          isActive: link.isActive,
          url: `/book/${link.slug}`
        })),
        message: `Disconnecting this account will affect ${affectedBookingLinks.length} booking link(s). These booking links will be deleted and will no longer be accessible.`
      }, { status: 409 }); // 409 Conflict
    }

    // If force=true or no booking links, proceed with deletion
    // Delete booking links first (if any)
    if (affectedBookingLinks.length > 0) {
      const bookingLinkIds = affectedBookingLinks.map(link => link.id);
      await prisma.bookingLink.deleteMany({
        where: { id: { in: bookingLinkIds } }
      });
      console.log(`Deleted ${bookingLinkIds.length} booking link(s)`);
    }

    // Delete all events for all calendars in this connection
    for (const calendar of connection.calendars) {
      await prisma.composioCalendarEvent.deleteMany({
        where: { calendarId: calendar.id }
      });
    }

    // Delete all calendars for this connection
    await prisma.composioCalendar.deleteMany({
      where: { connectionId: connection.id }
    });

    // Delete the connection from Composio platform
    try {
      console.log(`Deleting connection from Composio: ${connection.connectionId}`);
      await composio.connectedAccounts.delete(connection.connectionId);
      console.log('Successfully deleted from Composio');
    } catch (composioError: any) {
      console.error('Failed to delete from Composio:', composioError);
      // Continue with local deletion even if Composio deletion fails
    }

    // Delete the connection from local database
    await prisma.composioConnection.delete({
      where: { id: connectionId }
    });

    console.log(`Successfully disconnected connection ${connectionId} (${connection.email})`);

    return NextResponse.json({
      success: true,
      message: 'Connection disconnected successfully'
    });

  } catch (error: any) {
    console.error('Disconnect error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to disconnect account',
      details: error
    }, { status: 500 });
  }
}
