import { NextRequest, NextResponse } from 'next/server';
import { composio } from '@/lib/composio-client';
import { prisma } from '@/lib/prisma';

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
 * Update an existing calendar event
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const { eventId } = await params;
    const body = await req.json();
    const {
      userId,
      title,
      description,
      location,
      startTime,
      endTime,
      isAllDay,
      timezone,
      attendees
    } = body;

    if (!userId) {
      return NextResponse.json({
        error: 'userId is required'
      }, { status: 400 });
    }

    // Get event with calendar and connection
    const event = await prisma.composioCalendarEvent.findUnique({
      where: { id: eventId },
      include: {
        calendar: {
          include: {
            connection: true
          }
        }
      }
    });

    if (!event) {
      return NextResponse.json({
        error: 'Event not found'
      }, { status: 404 });
    }

    if (event.calendar.connection.userId !== userId) {
      return NextResponse.json({
        error: 'Unauthorized'
      }, { status: 403 });
    }

    // Prepare update data
    const updateData: any = {};

    if (title !== undefined) updateData.summary = title;
    if (description !== undefined) updateData.description = description;
    if (location !== undefined) updateData.location = location;

    if (startTime !== undefined) {
      const finalIsAllDay = isAllDay !== undefined ? isAllDay : event.isAllDay;
      updateData.start = finalIsAllDay
        ? { date: formatDateOnly(startTime) }
        : { dateTime: new Date(startTime).toISOString(), timeZone: timezone || event.timezone || 'UTC' };
    }

    if (endTime !== undefined) {
      const finalIsAllDay = isAllDay !== undefined ? isAllDay : event.isAllDay;
      updateData.end = finalIsAllDay
        ? { date: formatDateOnly(endTime) }
        : { dateTime: new Date(endTime).toISOString(), timeZone: timezone || event.timezone || 'UTC' };
    }

    if (attendees !== undefined) {
      updateData.attendees = attendees.map((email: string) => ({ email }));
    }

    // Get access token
    const accountInfo: any = await composio.connectedAccounts.get(event.calendar.connection.connectionId);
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

    // Update event via Google Calendar API
    const updateUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(event.calendar.providerCalendarId)}/events/${encodeURIComponent(event.providerEventId)}`;
    
    const updateResponse = await fetch(updateUrl, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updateData)
    });

    if (!updateResponse.ok) {
      const errorText = await updateResponse.text();
      console.error('Event update error:', errorText);
      throw new Error(`Failed to update event: ${updateResponse.status}`);
    }

    // Update event in database
    const dbUpdateData: any = {
      lastSyncedAt: new Date()
    };

    if (title !== undefined) dbUpdateData.title = title;
    if (description !== undefined) dbUpdateData.description = description;
    if (location !== undefined) dbUpdateData.location = location;
    if (startTime !== undefined) dbUpdateData.startTime = new Date(startTime);
    if (endTime !== undefined) dbUpdateData.endTime = new Date(endTime);
    if (isAllDay !== undefined) dbUpdateData.isAllDay = isAllDay;
    if (timezone !== undefined) dbUpdateData.timezone = timezone;
    if (attendees !== undefined) dbUpdateData.attendees = attendees;

    const updatedEvent = await prisma.composioCalendarEvent.update({
      where: { id: eventId },
      data: dbUpdateData,
      include: {
        calendar: {
          select: {
            id: true,
            name: true,
            color: true
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      event: updatedEvent
    });

  } catch (error: any) {
    console.error('Event update error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to update event',
      details: error.response?.data || error
    }, { status: 500 });
  }
}

/**
 * Delete a calendar event
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const { eventId } = await params;
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({
        error: 'userId is required'
      }, { status: 400 });
    }

    // Get event with calendar and connection
    const event = await prisma.composioCalendarEvent.findUnique({
      where: { id: eventId },
      include: {
        calendar: {
          include: {
            connection: true
          }
        }
      }
    });

    if (!event) {
      return NextResponse.json({
        error: 'Event not found'
      }, { status: 404 });
    }

    if (event.calendar.connection.userId !== userId) {
      return NextResponse.json({
        error: 'Unauthorized'
      }, { status: 403 });
    }

    // Get access token
    const accountInfo: any = await composio.connectedAccounts.get(event.calendar.connection.connectionId);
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

    // Delete event via Google Calendar API
    const deleteUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(event.calendar.providerCalendarId)}/events/${encodeURIComponent(event.providerEventId)}`;
    
    const deleteResponse = await fetch(deleteUrl, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!deleteResponse.ok && deleteResponse.status !== 204 && deleteResponse.status !== 410) {
      const errorText = await deleteResponse.text();
      console.error('Event delete error:', errorText);
      throw new Error(`Failed to delete event: ${deleteResponse.status}`);
    }

    // Delete event from database
    await prisma.composioCalendarEvent.delete({
      where: { id: eventId }
    });

    return NextResponse.json({
      success: true,
      message: 'Event deleted successfully'
    });

  } catch (error: any) {
    console.error('Event deletion error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to delete event',
      details: error.response?.data || error
    }, { status: 500 });
  }
}
