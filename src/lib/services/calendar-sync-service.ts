import { composio } from '@/lib/composio-client';
import { prisma } from '@/lib/prisma';

export class CalendarSyncService {
  /**
   * Sync a single calendar's events using incremental sync
   */
  async syncCalendar(calendarId: string) {
    try {
      const calendar = await prisma.composioCalendar.findUnique({
        where: { id: calendarId },
        include: { connection: true }
      });

      if (!calendar) {
        throw new Error(`Calendar ${calendarId} not found`);
      }

      if (!calendar.isSelected) {
        console.log(`Skipping calendar ${calendar.name} - not selected for sync`);
        return { skipped: true, reason: 'not_selected' };
      }

      // Use incremental sync if we have a sync token
      const params: any = {
        calendarId: calendar.providerCalendarId,
        maxResults: 250
      };

      if (calendar.syncToken) {
        params.syncToken = calendar.syncToken;
      } else {
        // First sync - get events from now onwards
        params.timeMin = new Date().toISOString();
      }

      // Execute sync action via Composio
      const result = await composio.actions.execute({
        entityId: calendar.connection.entityId,
        action: 'GOOGLECALENDAR_SYNC_EVENTS',
        params
      });

      if (!result.successful) {
        throw new Error(result.error || 'Failed to sync events');
      }

      const events = result.data?.items || [];
      const newSyncToken = result.data?.nextSyncToken;

      // Process events
      let created = 0;
      let updated = 0;
      let deleted = 0;

      for (const event of events) {
        // Handle deleted events
        if (event.status === 'cancelled') {
          const deletedCount = await prisma.composioCalendarEvent.deleteMany({
            where: {
              calendarId: calendar.id,
              providerEventId: event.id
            }
          });
          deleted += deletedCount.count;
          continue;
        }

        // Skip events without start time
        if (!event.start?.dateTime && !event.start?.date) {
          continue;
        }

        // Parse start and end times
        const startTime = event.start.dateTime
          ? new Date(event.start.dateTime)
          : new Date(event.start.date);

        const endTime = event.end?.dateTime
          ? new Date(event.end.dateTime)
          : event.end?.date
            ? new Date(event.end.date)
            : new Date(startTime.getTime() + 3600000); // Default 1 hour

        const isAllDay = !event.start.dateTime;

        // Upsert event
        const existingEvent = await prisma.composioCalendarEvent.findUnique({
          where: {
            calendarId_providerEventId: {
              calendarId: calendar.id,
              providerEventId: event.id
            }
          }
        });

        await prisma.composioCalendarEvent.upsert({
          where: {
            calendarId_providerEventId: {
              calendarId: calendar.id,
              providerEventId: event.id
            }
          },
          create: {
            calendarId: calendar.id,
            providerEventId: event.id,
            title: event.summary || '(No title)',
            description: event.description,
            location: event.location,
            startTime,
            endTime,
            isAllDay,
            timezone: event.start.timeZone,
            status: event.status || 'confirmed',
            transparency: event.transparency || 'opaque',
            attendees: event.attendees || null,
            lastSyncedAt: new Date()
          },
          update: {
            title: event.summary || '(No title)',
            description: event.description,
            location: event.location,
            startTime,
            endTime,
            isAllDay,
            timezone: event.start.timeZone,
            status: event.status || 'confirmed',
            transparency: event.transparency || 'opaque',
            attendees: event.attendees || null,
            lastSyncedAt: new Date()
          }
        });

        if (existingEvent) {
          updated++;
        } else {
          created++;
        }
      }

      // Update calendar sync token and timestamp
      await prisma.composioCalendar.update({
        where: { id: calendar.id },
        data: {
          syncToken: newSyncToken,
          lastSyncedAt: new Date()
        }
      });

      return {
        success: true,
        calendarName: calendar.name,
        created,
        updated,
        deleted,
        total: events.length
      };

    } catch (error: any) {
      // If sync token is invalid, clear it and retry
      if (error.message?.includes('sync token') || error.message?.includes('410')) {
        console.log(`Sync token invalid for calendar ${calendarId}, clearing and retrying...`);
        await prisma.composioCalendar.update({
          where: { id: calendarId },
          data: { syncToken: null }
        });
        // Retry once
        return this.syncCalendar(calendarId);
      }

      console.error(`Error syncing calendar ${calendarId}:`, error);
      throw error;
    }
  }

  /**
   * Sync all calendars for a user
   */
  async syncUserCalendars(userId: string) {
    try {
      // Get all connections for this user
      const connections = await prisma.composioConnection.findMany({
        where: {
          userId
        },
        include: {
          calendars: {
            where: {
              isSelected: true
            }
          }
        }
      });

      if (connections.length === 0) {
        throw new Error('No calendar connections found');
      }

      const results = [];
      let totalCreated = 0;
      let totalUpdated = 0;
      let totalDeleted = 0;

      // Sync all calendars from all connections
      for (const connection of connections) {
        for (const calendar of connection.calendars) {
        try {
          const result = await this.syncCalendar(calendar.id);
          results.push(result);

          if (result.success) {
            totalCreated += result.created || 0;
            totalUpdated += result.updated || 0;
            totalDeleted += result.deleted || 0;
          }
        } catch (error: any) {
          console.error(`Failed to sync calendar ${calendar.name}:`, error);
          results.push({
            success: false,
            calendarName: calendar.name,
            error: error.message
          });
        }
        }
      }

      // Update all connection last sync times
      for (const connection of connections) {
        await prisma.composioConnection.update({
          where: { id: connection.id },
          data: { lastSyncAt: new Date() }
        });
      }

      const totalCalendars = connections.reduce((sum, conn) => sum + conn.calendars.length, 0);

      return {
        success: true,
        calendarsProcessed: totalCalendars,
        totalCreated,
        totalUpdated,
        totalDeleted,
        results
      };

    } catch (error: any) {
      console.error(`Error syncing calendars for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Get upcoming events for a user across all calendars
   */
  async getUpcomingEvents(userId: string, limit = 50) {
    const connections = await prisma.composioConnection.findMany({
      where: {
        userId
      },
      include: {
        calendars: {
          where: { isSelected: true },
          include: {
            events: {
              where: {
                startTime: {
                  gte: new Date()
                },
                status: {
                  not: 'cancelled'
                }
              },
              orderBy: {
                startTime: 'asc'
              },
              take: limit
            }
          }
        }
      }
    });

    if (connections.length === 0) {
      return [];
    }

    // Flatten and sort events from all calendars across all connections
    const allEvents = connections.flatMap(conn =>
      conn.calendars.flatMap(cal =>
        cal.events.map(event => ({
          ...event,
          calendarName: cal.name,
          calendarColor: cal.color
        }))
      )
    );

    return allEvents
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
      .slice(0, limit);
  }
}

// Export singleton instance
export const calendarSyncService = new CalendarSyncService();
