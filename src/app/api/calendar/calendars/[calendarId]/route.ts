import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * Update calendar settings (e.g., toggle sync on/off)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ calendarId: string }> }
) {
  try {
    const { calendarId } = await params;
    const body = await req.json();
    const { isSelected } = body;

    if (isSelected === undefined) {
      return NextResponse.json({
        error: 'isSelected is required'
      }, { status: 400 });
    }

    // Update calendar selection
    const calendar = await prisma.composioCalendar.update({
      where: { id: calendarId },
      data: { isSelected }
    });

    return NextResponse.json({
      success: true,
      calendar
    });

  } catch (error: any) {
    console.error('Calendar update error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to update calendar',
      details: error
    }, { status: 500 });
  }
}
