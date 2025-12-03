import { NextRequest, NextResponse } from 'next/server';
import { composio } from '@/lib/composio-client';
import { prisma } from '@/lib/prisma';
import { requireAuth, isAuthError } from '@/lib/api-auth';

/**
 * Helper function to format date without timezone conversion
 * Prevents dates from shifting when converted to UTC
 */
function formatDateOnly(dateInput: string | Date): string {
  const d = new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Create a new calendar event
 */
export async function POST(req: NextRequest) {
  try {
    const userOrError = await requireAuth();
    if (isAuthError(userOrError)) return userOrError;
    const user = userOrError;

    const body = await req.json();
    const {
      calendarId,
      title,
      description,
      location,
      startTime,
      endTime,
      isAllDay = false,
      timezone,
      attendees = [],
      addGoogleMeet = false
    } = body;

    // Validate required fields
    if (!calendarId || !title || !startTime || !endTime) {
      return NextResponse.json({
        error: 'Missing required fields: calendarId, title, startTime, endTime'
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

    if (calendar.connection.userId !== user.id) {
      return NextResponse.json({
        error: 'Unauthorized - Calendar does not belong to you'
      }, { status: 403 });
    }

    // Get access token
    const accountInfo: any = await composio.connectedAccounts.get(calendar.connection.connectionId);
    let accessToken = accountInfo.data?.access_token || accountInfo.params?.access_token;
    
    if (!accessToken || accessToken === 'REDACTED') {
      const authHeader = accountInfo.data?.headers?.Authorization || accountInfo.params?.headers?.Authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        accessToken = authHeader.substring(7);
      }
    }

    if (!accessToken || accessToken === 'REDACTED') {
      throw new Error('No valid access token found');
    }

    // Prepare event data for Google Calendar API
    const eventData: any = {
      summary: title,
      description,
      location,
      start: isAllDay
        ? { date: formatDateOnly(startTime) }
        : { dateTime: new Date(startTime).toISOString(), timeZone: timezone || 'UTC' },
      end: isAllDay
        ? { date: formatDateOnly(endTime) }
        : { dateTime: new Date(endTime).toISOString(), timeZone: timezone || 'UTC' }
    };

    if (attendees.length > 0) {
      eventData.attendees = attendees.map((email: string) => ({ email }));
    }

    // Add Google Meet conference if requested
    if (addGoogleMeet) {
      eventData.conferenceData = {
        createRequest: {
          requestId: crypto.randomUUID(), // Unique ID per request
          conferenceSolutionKey: { type: "hangoutsMeet" }
        }
      };
    }

    // Create event via Google Calendar API
    const createUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendar.providerCalendarId)}/events${addGoogleMeet ? '?conferenceDataVersion=1' : ''}`;
    
    const createResponse = await fetch(createUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(eventData)
    });

    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      console.error('Event creation error:', errorText);
      throw new Error(`Failed to create event: ${createResponse.status}`);
    }

    const createdEvent = await createResponse.json();

    // Extract meet link if conference was created
    const meetLink = createdEvent.hangoutLink || null;
    const conferenceData = createdEvent.conferenceData || null;

    // If meet link was created, optionally append to location
    let finalLocation = location;
    if (meetLink && addGoogleMeet) {
      finalLocation = location ? `${location}\n\nJoin: ${meetLink}` : meetLink;
    }

    // Store event in database
    const dbEvent = await prisma.composioCalendarEvent.create({
      data: {
        calendarId: calendar.id,
        providerEventId: createdEvent.id,
        title,
        description,
        location: finalLocation,
        meetLink,
        conferenceData,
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
      event: {
        ...dbEvent,
        meetLink: dbEvent.meetLink,
        conferenceData: dbEvent.conferenceData
      }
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
    const userOrError = await requireAuth();
    if (isAuthError(userOrError)) return userOrError;
    const user = userOrError;

    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Build where clause
    const where: any = {
      calendar: {
        connection: {
          userId: user.id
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
        meetLink: event.meetLink,
        conferenceData: event.conferenceData,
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
