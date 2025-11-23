import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/booking-link/:slug
 * Fetch public booking link data
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const bookingLink = await prisma.bookingLink.findUnique({
      where: { slug, isActive: true },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        },
        calendar: {
          select: {
            id: true,
            name: true,
            color: true
          }
        }
      }
    });

    if (!bookingLink) {
      return NextResponse.json({
        error: 'Booking link not found'
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      bookingLink: {
        title: bookingLink.title,
        description: bookingLink.description,
        durations: bookingLink.durations,
        defaultDuration: bookingLink.defaultDuration,
        timezone: bookingLink.timezone,
        ownerName: bookingLink.user.name || bookingLink.user.email
      }
    });
  } catch (error: any) {
    console.error('Public booking link fetch error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to fetch booking link'
    }, { status: 500 });
  }
}
