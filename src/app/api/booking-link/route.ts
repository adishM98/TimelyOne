import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/booking-link
 * Fetch booking link settings for current user
 */
export async function GET(req: NextRequest) {
  try {
    // Get user from setup endpoint (single-user app)
    const userRes = await fetch(`${req.nextUrl.origin}/api/setup`);
    const userData = await userRes.json();

    if (!userData.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const bookingLink = await prisma.bookingLink.findFirst({
      where: { userId: userData.user.id },
      include: {
        calendar: {
          select: {
            id: true,
            name: true,
            color: true,
            connection: {
              select: {
                provider: true,
                email: true
              }
            }
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      bookingLink
    });
  } catch (error: any) {
    console.error('Booking link fetch error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to fetch booking link'
    }, { status: 500 });
  }
}

/**
 * POST /api/booking-link
 * Create or update booking link settings
 */
export async function POST(req: NextRequest) {
  try {
    // Get user from setup endpoint (single-user app)
    const userRes = await fetch(`${req.nextUrl.origin}/api/setup`);
    const userData = await userRes.json();

    if (!userData.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      slug,
      title,
      description,
      calendarId,
      durations,
      defaultDuration,
      bufferTime,
      timezone,
      workingHours,
      isActive
    } = body;

    // Validate calendar belongs to user
    const calendar = await prisma.composioCalendar.findFirst({
      where: {
        id: calendarId,
        connection: {
          userId: userData.user.id
        }
      }
    });

    if (!calendar) {
      return NextResponse.json({
        error: 'Calendar not found or not accessible'
      }, { status: 404 });
    }

    // Check if slug is already taken
    const existingSlug = await prisma.bookingLink.findUnique({
      where: { slug }
    });

    if (existingSlug && existingSlug.userId !== userData.user.id) {
      return NextResponse.json({
        error: 'This booking URL is already taken'
      }, { status: 400 });
    }

    // Upsert booking link
    const bookingLink = await prisma.bookingLink.upsert({
      where: {
        userId: userData.user.id
      },
      update: {
        slug,
        title,
        description,
        calendarId,
        durations,
        defaultDuration,
        bufferTime,
        timezone,
        workingHours,
        isActive
      },
      create: {
        userId: userData.user.id,
        slug,
        title: title || 'Book a Meeting',
        description,
        calendarId,
        durations: durations || [15, 30, 60],
        defaultDuration: defaultDuration || 30,
        bufferTime: bufferTime || 0,
        timezone: timezone || 'UTC',
        workingHours,
        isActive: isActive ?? true
      },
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
      bookingLink
    });
  } catch (error: any) {
    console.error('Booking link save error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to save booking link'
    }, { status: 500 });
  }
}
