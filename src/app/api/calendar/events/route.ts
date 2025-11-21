import { NextRequest, NextResponse } from 'next/server';
import { composio } from '@/lib/composio-client';
import { prisma } from '@/lib/prisma';

/**
 * Create a new calendar event
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      userId,
      calendarId,
      title,
      description,
      location,
      startTime,
      endTime,
      isAllDay = false,
      timezone,
      attendees = []
    } = body;

    // Validate required fields
    if (!userId || !calendarId || !title || !startTime || !endTime) {
      return NextResponse.json({
        error: 'Missing required fields: userId, calendarId, title, startTime, endTime'
      }, { status: 400 });
    }

    // Get calendar and connection
    const calendar = await prisma.composioCalendar.findUnique({
      where: { id: calendarId },
      include: { connection: true }
    });

    if (!calendar) {
      return NextResponse.json({
        error: 'Calendar not found'
      }, { status: 404 });
    }

    if (calendar.connection.userId !== userId) {
      return NextResponse.json({
        error: 'Unauthorized'
      }, { status: 403 });
    }

    // Prepare event data
    const eventData: any = {
      calendarId: calendar.providerCalendarId,
      summary: title,
      description,
      location,
      start: isAllDay
        ? { date: new Date(startTime).toISOString().split('T')[0] }
        : { dateTime: new Date(startTime).toISOString(), timeZone: timezone || 'UTC' },
      end: isAllDay
        ? { date: new Date(endTime).toISOString().split('T')[0] }
        : { dateTime: new Date(endTime).toISOString(), timeZone: timezone || 'UTC' }
    };

    if (attendees.length > 0) {
      eventData.attendees = attendees.map((email: string) => ({ email }));
    }

    // Create event via Composio
    const result = await composio.actions.execute({
      entityId: calendar.connection.entityId,
      action: 'GOOGLECALENDAR_CREATE_EVENT',
      params: eventData
    });

    if (!result.successful || !result.data) {
      throw new Error(result.error || 'Failed to create event');
    }

    const createdEvent = result.data;

    // Store event in database
    const dbEvent = await prisma.composioCalendarEvent.create({
      data: {
        calendarId: calendar.id,
        providerEventId: createdEvent.id,
        title,
        description,
        location,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        isAllDay,
        timezone: timezone || 'UTC',
        status: 'confirmed',
        transparency: 'opaque',
        attendees: attendees.length > 0 ? attendees : null,
        lastSyncedAt: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      event: dbEvent
    });

  } catch (error: any) {
    console.error('Event creation error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to create event',
      details: error.response?.data || error
    }, { status: 500 });
  }
}

/**
 * Get events for a user
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    if (!userId) {
      return NextResponse.json({
        error: 'userId is required'
      }, { status: 400 });
    }

    // Build where clause
    const where: any = {
      calendar: {
        connection: {
          userId
        }
      },
      status: {
        not: 'cancelled'
      }
    };

    if (startDate && endDate) {
      where.startTime = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    // Fetch events
    const events = await prisma.composioCalendarEvent.findMany({
      where,
      include: {
        calendar: {
          select: {
            id: true,
            name: true,
            color: true,
            providerCalendarId: true
          }
        }
      },
      orderBy: {
        startTime: 'asc'
      }
    });

    return NextResponse.json({
      success: true,
      events: events.map(event => ({
        id: event.id,
        title: event.title,
        description: event.description,
        location: event.location,
        startTime: event.startTime,
        endTime: event.endTime,
        isAllDay: event.isAllDay,
        timezone: event.timezone,
        status: event.status,
        attendees: event.attendees,
        calendar: event.calendar
      }))
    });

  } catch (error: any) {
    console.error('Event fetch error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to fetch events'
    }, { status: 500 });
  }
}
