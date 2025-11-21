import { NextRequest, NextResponse } from 'next/server';
import { calendarSyncService } from '@/lib/services/calendar-sync-service';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { userId, calendarId, forceFullSync } = await req.json();

    // If forceFullSync is true, clear sync tokens and all events
    if (forceFullSync && userId) {
      console.log('Force full sync requested - clearing sync tokens and events');
      
      // Clear all sync tokens for user's calendars
      await prisma.composioCalendar.updateMany({
        where: {
          connection: {
            userId
          }
        },
        data: {
          syncToken: null
        }
      });

      // Delete all events for user's calendars
      const userCalendars = await prisma.composioCalendar.findMany({
        where: {
          connection: {
            userId
          }
        },
        select: { id: true }
      });

      const calendarIds = userCalendars.map(cal => cal.id);
      
      await prisma.composioCalendarEvent.deleteMany({
        where: {
          calendarId: {
            in: calendarIds
          }
        }
      });

      console.log('Cleared sync tokens and deleted all events');
    }

    // If calendarId provided, sync single calendar
    if (calendarId) {
      const result = await calendarSyncService.syncCalendar(calendarId);
      return NextResponse.json(result);
    }

    // Otherwise sync all calendars for user
    if (!userId) {
      return NextResponse.json({
        error: 'userId or calendarId is required'
      }, { status: 400 });
    }

    const result = await calendarSyncService.syncUserCalendars(userId);
    return NextResponse.json(result);

  } catch (error: any) {
    console.error('Sync error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to sync calendars',
      details: error
    }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({
        error: 'userId is required'
      }, { status: 400 });
    }

    // Get sync status for all connections
    const connections = await prisma.composioConnection.findMany({
      where: {
        userId
      },
      include: {
        calendars: {
          select: {
            id: true,
            name: true,
            isSelected: true,
            lastSyncedAt: true,
            _count: {
              select: { events: true }
            }
          }
        }
      }
    });

    return NextResponse.json({
      connections: connections.map(conn => ({
        id: conn.id,
        provider: conn.provider,
        email: conn.email,
        lastSyncAt: conn.lastSyncAt,
        calendars: conn.calendars.map(cal => ({
          id: cal.id,
          name: cal.name,
          isSelected: cal.isSelected,
          lastSyncedAt: cal.lastSyncedAt,
          eventCount: cal._count.events
        }))
      }))
    });

  } catch (error: any) {
    console.error('Sync status error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to get sync status'
    }, { status: 500 });
  }
}
