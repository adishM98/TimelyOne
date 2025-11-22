import { composio } from '@/lib/composio-client';
import { prisma } from '@/lib/prisma';

export class CalendarSyncService {
  /**
   * Sync a single calendar's events using incremental sync
   */
  async syncCalendar(calendarId: string): Promise<any> {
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

      // Get access token from connection
      const accountInfo: any = await composio.connectedAccounts.get(calendar.connection.connectionId);
      let accessToken = accountInfo.data?.access_token || accountInfo.params?.access_token;
      
      // If access_token is REDACTED, extract from Authorization header
      if (!accessToken || accessToken === 'REDACTED') {
        const authHeader = accountInfo.data?.headers?.Authorization || accountInfo.params?.headers?.Authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          accessToken = authHeader.substring(7);
        }
      }

      if (!accessToken || accessToken === 'REDACTED') {
        throw new Error('No valid access token found for calendar sync');
      }

      // Build query parameters for Google Calendar API
      const queryParams = new URLSearchParams({
        maxResults: '250'
      });

      if (calendar.syncToken) {
        // Incremental sync using sync token
        // Note: Cannot use singleEvents or orderBy with syncToken
        queryParams.set('syncToken', calendar.syncToken);
        queryParams.set('showDeleted', 'true');
      } else {
        // Full sync - get events from 30 days ago to future
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        queryParams.set('timeMin', thirtyDaysAgo.toISOString());
        queryParams.set('singleEvents', 'true');
        queryParams.set('orderBy', 'startTime');
        queryParams.set('showDeleted', 'true');
      }

      // Call Google Calendar API directly
      const eventsUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendar.providerCalendarId)}/events?${queryParams.toString()}`;
      
      const eventsResponse = await fetch(eventsUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!eventsResponse.ok) {
        const errorText = await eventsResponse.text();
        console.error('Google Calendar API error:', errorText);
        
        // Handle invalid sync token (410 Gone)
        if (eventsResponse.status === 410) {
          throw new Error('sync token invalid - 410');
        }
        
        throw new Error(`Failed to sync calendar events: ${eventsResponse.status}`);
      }

      const eventsData = await eventsResponse.json();
      const events = eventsData.items || [];
      const newSyncToken = eventsData.nextSyncToken;

      // Process events
      let created = 0;
      let updated = 0;
      let deleted = 0;

      for (const event of events) {
        // Handle deleted/cancelled events
        if (event.status === 'cancelled') {
          console.log(`Deleting cancelled event: ${event.id} (${event.summary || 'No title'})`);
          const deletedCount = await prisma.composioCalendarEvent.deleteMany({
            where: {
              calendarId: calendar.id,
              providerEventId: event.id
            }
          });
          deleted += deletedCount.count;
          console.log(`Deleted ${deletedCount.count} event(s) from database`);
          continue;
        }

        // Skip events without start time
        if (!event.start?.dateTime && !event.start?.date) {
          continue;
        }

        const isAllDay = !event.start.dateTime;

        // Parse start and end times
        // For all-day events, we need to handle the date carefully to avoid timezone shifts
        let startTime: Date;
        let endTime: Date;

        if (isAllDay) {
          // For all-day events, parse as local date at midnight
          // e.g., "2025-11-28" should be Nov 28 at 00:00 local time, not UTC
          const [startYear, startMonth, startDay] = event.start.date.split('-').map(Number);
          startTime = new Date(startYear, startMonth - 1, startDay, 0, 0, 0);

          if (event.end?.date) {
            const [endYear, endMonth, endDay] = event.end.date.split('-').map(Number);
            endTime = new Date(endYear, endMonth - 1, endDay, 0, 0, 0);
          } else {
            // Default: same day end
            endTime = new Date(startYear, startMonth - 1, startDay, 23, 59, 59);
          }
        } else {
          // For timed events, use the dateTime which includes timezone info
          startTime = new Date(event.start.dateTime);
          endTime = event.end?.dateTime
            ? new Date(event.end.dateTime)
            : new Date(startTime.getTime() + 3600000); // Default 1 hour
        }

        // Extract meet link and conference data if available
        const meetLink = event.hangoutLink || null;
        const conferenceData = event.conferenceData || null;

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
            meetLink,
            conferenceData,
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
            meetLink,
            conferenceData,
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
