import { NextRequest, NextResponse } from 'next/server';
import { composio } from '@/lib/composio-client';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    console.log('=== CALLBACK HANDLER STARTED ===');

    // Get user
    const user = await prisma.user.findFirst();

    if (!user) {
      console.log('ERROR: No user found');
      return NextResponse.redirect(
        new URL('/setup?error=no_user', req.url)
      );
    }

    const userId = user.id;
    console.log('User ID:', userId);

    // Get the connected account from Composio
    console.log('Fetching connected accounts from Composio...');
    const connectedAccounts = await composio.connectedAccounts.list({
      userIds: [userId]
    });

    console.log('Composio response:', JSON.stringify(connectedAccounts, null, 2));
    console.log('Connected accounts items:', connectedAccounts.items);

    // Debug each account
    connectedAccounts.items?.forEach((acc: any, index: number) => {
      console.log(`Account ${index}:`, {
        id: acc.id,
        status: acc.status,
        toolkitSlug: acc.toolkit?.slug,
        appName: acc.appName
      });
    });

    // Check for Google Calendar - only include ACTIVE accounts
    const googleAccount = connectedAccounts.items?.find(
      (acc: any) => {
        const isActive = acc.status === 'ACTIVE';
        const isGoogle = acc.toolkit?.slug === 'googlecalendar' ||
                        acc.appName === 'googlecalendar' ||
                        acc.appName === 'GOOGLECALENDAR';
        console.log(`Checking account ${acc.id}: isActive=${isActive}, isGoogle=${isGoogle}`);
        return isActive && isGoogle;
      }
    );

    // Check for Microsoft Teams - only include ACTIVE accounts
    const teamsAccount = connectedAccounts.items?.find(
      (acc: any) =>
        acc.status === 'ACTIVE' &&
        (acc.toolkit?.slug === 'microsoftteams' ||
         acc.appName === 'microsoftteams' ||
         acc.appName === 'MICROSOFT_TEAMS')
    );

    console.log('Google account found:', !!googleAccount);
    console.log('Teams account found:', !!teamsAccount);

    if (!googleAccount && !teamsAccount) {
      console.log('ERROR: No Google or Teams account found in Composio response');
      return NextResponse.redirect(
        new URL('/connections?error=connection_failed', req.url)
      );
    }

    // Save Google Calendar connection if found
    if (googleAccount) {
      console.log('Saving Google account:', googleAccount.id);

      // Check if this specific connection already exists
      const existingConnection = await prisma.composioConnection.findUnique({
        where: {
          userId_provider_connectionId: {
            userId,
            provider: 'google',
            connectionId: googleAccount.id
          }
        }
      });

      console.log('Existing connection:', existingConnection ? 'Found' : 'Not found');

      let savedConnection;
      if (!existingConnection) {
        console.log('Creating new connection...');
        // Create new connection (allows multiple accounts)
        savedConnection = await prisma.composioConnection.create({
          data: {
            userId,
            entityId: userId,
            connectionId: googleAccount.id,
            provider: 'google',
            email: (googleAccount as any).email || (googleAccount as any).accountName || googleAccount.id,
            status: 'ACTIVE',
            connectedAt: new Date()
          }
        });
        console.log('Connection created:', savedConnection.id);
      } else {
        console.log('Updating existing connection...');
        // Update existing connection
        savedConnection = await prisma.composioConnection.update({
          where: { id: existingConnection.id },
          data: {
            status: 'ACTIVE',
            email: (googleAccount as any).email || (googleAccount as any).accountName || googleAccount.id,
            connectedAt: new Date()
          }
        });
        console.log('Connection updated');
      }

      console.log('Triggering calendar discovery...');
      // Trigger calendar discovery in background to get user email
      fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/calendar/discover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, provider: 'google', connectionId: savedConnection.id })
      }).catch(err => console.error('Background discovery error:', err));
    }

    // Save Microsoft Teams connection if found
    if (teamsAccount) {
      // Check if this specific connection already exists
      const existingConnection = await prisma.composioConnection.findUnique({
        where: {
          userId_provider_connectionId: {
            userId,
            provider: 'microsoft',
            connectionId: teamsAccount.id
          }
        }
      });

      if (!existingConnection) {
        // Create new connection (allows multiple accounts)
        await prisma.composioConnection.create({
          data: {
            userId,
            entityId: userId,
            connectionId: teamsAccount.id,
            provider: 'microsoft',
            email: (teamsAccount as any).email || (teamsAccount as any).accountName || teamsAccount.id,
            status: 'ACTIVE',
            connectedAt: new Date()
          }
        });
      } else {
        // Update existing connection
        await prisma.composioConnection.update({
          where: { id: existingConnection.id },
          data: {
            status: 'ACTIVE',
            email: (teamsAccount as any).email || (teamsAccount as any).accountName || teamsAccount.id,
            connectedAt: new Date()
          }
        });
      }

      // For Microsoft Teams, sync meetings directly (no calendar discovery needed)
      fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/calendar/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, provider: 'microsoft' })
      }).catch(err => console.error('Background sync error:', err));
    }

    console.log('=== CALLBACK HANDLER COMPLETED SUCCESSFULLY ===');
    return NextResponse.redirect(
      new URL('/connections?success=true', req.url)
    );

  } catch (error: any) {
    console.error('=== CALLBACK HANDLER ERROR ===');
    console.error('Error details:', error);
    console.error('Error stack:', error.stack);
    return NextResponse.redirect(
      new URL('/connections?error=callback_failed', req.url)
    );
  }
}
