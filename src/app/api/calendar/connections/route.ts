import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, isAuthError } from '@/lib/api-auth';

export async function GET(req: NextRequest) {
  try {
    const userOrError = await requireAuth();
    if (isAuthError(userOrError)) return userOrError;
    const user = userOrError;

    const connections = await prisma.composioConnection.findMany({
      where: {
        userId: user.id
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
