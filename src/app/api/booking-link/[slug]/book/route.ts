import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { composio } from '@/lib/composio-client';

/**
 * POST /api/booking-link/:slug/book
 * Create a booking
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await req.json();
    const {
      guestName,
      guestEmail,
      guestNotes,
      startTime,
      duration
    } = body;

    // Validate required fields
    if (!guestName || !guestEmail || !startTime || !duration) {
      return NextResponse.json({
        error: 'Missing required fields'
      }, { status: 400 });
    }

    const bookingLink = await prisma.bookingLink.findUnique({
      where: { slug, isActive: true },
      include: {
        user: true,
        calendar: {
          include: {
            connection: true
          }
        }
      }
    });

    if (!bookingLink) {
      return NextResponse.json({
        error: 'Booking link not found'
      }, { status: 404 });
    }

    // Calculate end time
    const start = new Date(startTime);
    const end = new Date(start.getTime() + duration * 60000);

    // Get access token for calendar
    const accountInfo: any = await composio.connectedAccounts.get(
      bookingLink.calendar.connection.connectionId
    );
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

    // Create event in Google Calendar
    const eventData = {
      summary: `Meeting with ${guestName}`,
      description: guestNotes || `Booked via ${bookingLink.title}`,
      start: {
        dateTime: start.toISOString(),
        timeZone: bookingLink.timezone
      },
      end: {
        dateTime: end.toISOString(),
        timeZone: bookingLink.timezone
      },
      attendees: [
        { email: guestEmail, displayName: guestName }
      ],
      conferenceData: {
        createRequest: {
          requestId: crypto.randomUUID(),
          conferenceSolutionKey: { type: "hangoutsMeet" }
        }
      }
    };

    const createUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(bookingLink.calendar.providerCalendarId)}/events?conferenceDataVersion=1`;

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

    // Store event in database
    const dbEvent = await prisma.composioCalendarEvent.create({
      data: {
        calendarId: bookingLink.calendar.id,
        providerEventId: createdEvent.id,
        title: `Meeting with ${guestName}`,
        description: guestNotes,
        location: createdEvent.hangoutLink,
        meetLink: createdEvent.hangoutLink,
        conferenceData: createdEvent.conferenceData,
        startTime: start,
        endTime: end,
        isAllDay: false,
        timezone: bookingLink.timezone,
        status: 'confirmed',
        transparency: 'opaque',
        attendees: [guestEmail],
        lastSyncedAt: new Date()
      }
    });

    // Create booking record
    const booking = await prisma.booking.create({
      data: {
        bookingLinkId: bookingLink.id,
        eventId: dbEvent.id,
        guestName,
        guestEmail,
        guestNotes,
        startTime: start,
        endTime: end,
        duration,
        status: 'confirmed'
      }
    });

    return NextResponse.json({
      success: true,
      booking: {
        id: booking.id,
        startTime: booking.startTime,
        endTime: booking.endTime,
        meetLink: dbEvent.meetLink
      }
    });
  } catch (error: any) {
    console.error('Booking creation error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to create booking'
    }, { status: 500 });
  }
}
