import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { startOfDay, endOfDay, addMinutes, format } from 'date-fns';

/**
 * GET /api/booking-link/:slug/availability?date=YYYY-MM-DD&duration=30
 * Check available time slots for a given date
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get('date');
    const duration = parseInt(searchParams.get('duration') || '30');

    if (!dateStr) {
      return NextResponse.json({
        error: 'Date parameter required'
      }, { status: 400 });
    }

    const bookingLink = await prisma.bookingLink.findUnique({
      where: { slug, isActive: true }
    });

    if (!bookingLink) {
      return NextResponse.json({
        error: 'Booking link not found'
      }, { status: 404 });
    }

    // Parse working hours for the given date
    const date = new Date(dateStr);
    const dayOfWeek = format(date, 'EEEE').toLowerCase(); // monday, tuesday, etc.
    const workingHours: any = bookingLink.workingHours || {};
    const dayHours = workingHours[dayOfWeek];

    if (!dayHours || !dayHours.start || !dayHours.end) {
      // Default working hours: 9 AM to 5 PM
      return NextResponse.json({
        success: true,
        availableSlots: generateTimeSlots(
          date,
          '09:00',
          '17:00',
          duration,
          bookingLink.bufferTime,
          []
        )
      });
    }

    // Fetch existing events for the calendar on this date
    const startTime = startOfDay(date);
    const endTime = endOfDay(date);

    const existingEvents = await prisma.composioCalendarEvent.findMany({
      where: {
        calendarId: bookingLink.calendarId,
        startTime: { lte: endTime },
        endTime: { gte: startTime },
        status: { not: 'cancelled' }
      },
      select: {
        startTime: true,
        endTime: true
      }
    });

    // Generate available time slots
    const slots = generateTimeSlots(
      date,
      dayHours.start,
      dayHours.end,
      duration,
      bookingLink.bufferTime,
      existingEvents
    );

    return NextResponse.json({
      success: true,
      availableSlots: slots
    });
  } catch (error: any) {
    console.error('Availability check error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to check availability'
    }, { status: 500 });
  }
}

function generateTimeSlots(
  date: Date,
  startHour: string,
  endHour: string,
  duration: number,
  bufferTime: number,
  existingEvents: Array<{ startTime: Date; endTime: Date }>
): string[] {
  const slots: string[] = [];
  const [startH, startM] = startHour.split(':').map(Number);
  const [endH, endM] = endHour.split(':').map(Number);

  let currentTime = new Date(date);
  currentTime.setHours(startH, startM, 0, 0);

  const endTime = new Date(date);
  endTime.setHours(endH, endM, 0, 0);

  // Also skip past times for today
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  while (currentTime < endTime) {
    const slotEnd = addMinutes(currentTime, duration);

    if (slotEnd > endTime) break;

    // Skip if slot is in the past
    if (isToday && currentTime < now) {
      currentTime = addMinutes(currentTime, 30); // 30-minute intervals
      continue;
    }

    // Check if slot conflicts with existing events
    const hasConflict = existingEvents.some(event => {
      const eventStart = new Date(event.startTime);
      const eventEnd = new Date(event.endTime);

      // Add buffer time
      const slotStart = addMinutes(currentTime, -bufferTime);
      const slotEndWithBuffer = addMinutes(slotEnd, bufferTime);

      return slotStart < eventEnd && slotEndWithBuffer > eventStart;
    });

    if (!hasConflict) {
      slots.push(format(currentTime, 'HH:mm'));
    }

    currentTime = addMinutes(currentTime, 30); // 30-minute intervals
  }

  return slots;
}
