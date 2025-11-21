import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({
        error: 'userId is required'
      }, { status: 400 });
    }

    const connections = await prisma.composioConnection.findMany({
      where: {
        userId
      },
      include: {
        calendars: {
          select: {
            id: true,
            name: true,
            isSelected: true,
            color: true,
            _count: {
              select: { events: true }
            }
          }
        }
      }
    });

    return NextResponse.json({
      connections: connections.map(conn => ({
        id: conn.id,
        provider: conn.provider,
        email: conn.email,
        status: conn.status,
        connectedAt: conn.connectedAt,
        lastSyncAt: conn.lastSyncAt,
        calendars: conn.calendars.map(cal => ({
          id: cal.id,
          name: cal.name,
          isSelected: cal.isSelected,
          color: cal.color,
          eventCount: cal._count.events
        }))
      }))
    });

  } catch (error: any) {
    console.error('Fetch connections error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to fetch connections'
    }, { status: 500 });
  }
}
