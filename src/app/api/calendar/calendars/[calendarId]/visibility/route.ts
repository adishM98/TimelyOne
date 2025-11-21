import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ calendarId: string }> }
) {
  try {
    const { isSelected } = await req.json();
    const { calendarId } = await params;

    if (typeof isSelected !== 'boolean') {
      return NextResponse.json({
        error: 'isSelected must be a boolean'
      }, { status: 400 });
    }

    const calendar = await prisma.composioCalendar.update({
      where: { id: calendarId },
      data: { isSelected }
    });

    return NextResponse.json({
      success: true,
      calendar: {
        id: calendar.id,
        isSelected: calendar.isSelected
      }
    });

  } catch (error: any) {
    console.error('Toggle visibility error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to toggle calendar visibility'
    }, { status: 500 });
  }
}
