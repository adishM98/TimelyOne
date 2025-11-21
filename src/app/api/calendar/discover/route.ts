import { NextRequest, NextResponse } from 'next/server';
import { composio } from '@/lib/composio-client';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { userId, provider, connectionId } = await req.json();

    // If connectionId is provided, use that specific connection
    // Otherwise, find the first connection for this provider
    let connection;
    if (connectionId) {
      connection = await prisma.composioConnection.findUnique({
        where: { id: connectionId }
      });
    } else {
      connection = await prisma.composioConnection.findFirst({
        where: {
          userId,
          provider: provider || 'google'
        }
      });
    }

    if (!connection) {
      return NextResponse.json({
        error: 'Calendar connection not found'
      }, { status: 404 });
    }

    // Get account info to extract email from Composio
    console.log(`Fetching account info for connection: ${connection.connectionId}`);
    const accountInfo: any = await composio.connectedAccounts.get(connection.connectionId);

    console.log('Account info:', JSON.stringify(accountInfo, null, 2));

    // Try to extract email from account info
    let userEmail: string | null = null;

    // Check various possible locations for email
    if (accountInfo.data?.profile?.email) {
      userEmail = accountInfo.data.profile.email;
    } else if (accountInfo.data?.email) {
      userEmail = accountInfo.data.email;
    } else if (accountInfo.email) {
      userEmail = accountInfo.email;
    } else if (accountInfo.integrationAccountId) {
      userEmail = accountInfo.integrationAccountId;
    }

    console.log('Extracted email from account:', userEmail);

    // If we got email from account, update connection
    if (userEmail && connection.id) {
      await prisma.composioConnection.update({
        where: { id: connection.id },
        data: { email: userEmail }
      });
      console.log('Updated connection with email from account info:', userEmail);
    }

    // Continue to discover calendars by calling Google Calendar API directly
    console.log('Listing calendars using Google Calendar API...');
    
    // Get access token from account info - try multiple locations
    let accessToken = accountInfo.data?.access_token || accountInfo.params?.access_token;
    
    // If access_token is REDACTED or not found, try to extract from Authorization header
    if (!accessToken || accessToken === 'REDACTED') {
      const authHeader = accountInfo.data?.headers?.Authorization || accountInfo.params?.headers?.Authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        accessToken = authHeader.substring(7); // Remove 'Bearer ' prefix
        console.log('Extracted token from Authorization header');
      }
    }
    
    if (!accessToken || accessToken === 'REDACTED') {
      throw new Error('No valid access token found for calendar connection');
    }

    console.log('Access token length:', accessToken.length);

    // Call Google Calendar API directly
    const calendarListResponse = await fetch(
      'https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=100',
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!calendarListResponse.ok) {
      const errorText = await calendarListResponse.text();
      console.error('Calendar list API error:', errorText);
      throw new Error(`Failed to fetch calendars: ${calendarListResponse.status}`);
    }

    const calendarsData = await calendarListResponse.json();
    console.log('Calendars response:', JSON.stringify(calendarsData, null, 2));

    const calendars = calendarsData.items || [];

    if (!calendars || calendars.length === 0) {
      console.warn('No calendars found');
      // If we got email from account but no calendars, still return success
      if (userEmail) {
        return NextResponse.json({
          success: true,
          calendarsFound: 0,
          calendars: [],
          userEmail: userEmail,
          source: 'account_info'
        });
      }
      throw new Error('No calendars found');
    }

    // Extract user email from primary calendar
    // Google Calendar IDs are typically the user's email for their primary calendar
    const primaryCalendar = calendars.find((cal: any) => cal.primary);
    const emailFromCalendar = primaryCalendar?.id || calendars[0]?.id || null;
    
    // Use the email from calendar if we don't have one yet
    if (!userEmail && emailFromCalendar) {
      userEmail = emailFromCalendar;
      console.log('Discovered user email from calendar:', userEmail);
    }

    // Update connection with discovered email
    if (userEmail && connection.id) {
      await prisma.composioConnection.update({
        where: { id: connection.id },
        data: { email: userEmail }
      });
      console.log('Updated connection with email:', userEmail);
    }

    // Update connection with discovered email
    if (userEmail && connection.id) {
      await prisma.composioConnection.update({
        where: { id: connection.id },
        data: { email: userEmail }
      });
      console.log('Updated connection with email:', userEmail);
    }

    // Store calendars in database
    const created = [];
    for (const cal of calendars) {
      const calendar = await prisma.composioCalendar.upsert({
        where: {
          connectionId_providerCalendarId: {
            connectionId: connection.id,
            providerCalendarId: cal.id
          }
        },
        create: {
          connectionId: connection.id,
          providerCalendarId: cal.id,
          name: cal.summary || 'Unnamed Calendar',
          description: cal.description,
          color: cal.backgroundColor,
          isPrimary: cal.primary || false,
          isSelected: true // Default: sync all calendars
        },
        update: {
          name: cal.summary || 'Unnamed Calendar',
          description: cal.description,
          color: cal.backgroundColor,
          isPrimary: cal.primary || false
        }
      });
      created.push(calendar);
    }

    // Trigger initial sync for all calendars
    fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/calendar/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId })
    }).catch(err => console.error('Background sync error:', err));

    return NextResponse.json({
      success: true,
      calendarsFound: calendars.length,
      calendars: created,
      userEmail: userEmail // Include email in response
    });

  } catch (error: any) {
    console.error('Calendar discovery error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to discover calendars',
      details: error.response?.data || error
    }, { status: 500 });
  }
}
