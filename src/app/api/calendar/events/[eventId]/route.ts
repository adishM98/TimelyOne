import { NextRequest, NextResponse } from 'next/server';
import { composio } from '@/lib/composio-client';
import { prisma } from '@/lib/prisma';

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
        ? { date: new Date(startTime).toISOString().split('T')[0] }
        : { dateTime: new Date(startTime).toISOString(), timeZone: timezone || event.timezone || 'UTC' };
    }

    if (endTime !== undefined) {
      const finalIsAllDay = isAllDay !== undefined ? isAllDay : event.isAllDay;
      updateData.end = finalIsAllDay
        ? { date: new Date(endTime).toISOString().split('T')[0] }
        : { dateTime: new Date(endTime).toISOString(), timeZone: timezone || event.timezone || 'UTC' };
    }

    if (attendees !== undefined) {
      updateData.attendees = attendees.map((email: string) => ({ email }));
    }

    // Update event via Composio
    const result = await composio.actions.execute({
      entityId: event.calendar.connection.entityId,
      action: 'GOOGLECALENDAR_PATCH_EVENT',
      params: {
        calendarId: event.calendar.providerCalendarId,
        eventId: event.providerEventId,
        ...updateData
      }
    });

    if (!result.successful) {
      throw new Error(result.error || 'Failed to update event');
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

    // Delete event via Composio
    const result = await composio.actions.execute({
      entityId: event.calendar.connection.entityId,
      action: 'GOOGLECALENDAR_DELETE_EVENT',
      params: {
        calendarId: event.calendar.providerCalendarId,
        eventId: event.providerEventId
      }
    });

    if (!result.successful) {
      throw new Error(result.error || 'Failed to delete event');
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
