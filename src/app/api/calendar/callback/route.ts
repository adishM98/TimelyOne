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

    // Check for Outlook/Microsoft - only include ACTIVE accounts
    const outlookAccount = connectedAccounts.items?.find(
      (acc: any) =>
        acc.status === 'ACTIVE' &&
        (acc.toolkit?.slug === 'outlook' ||
         acc.toolkit?.slug === 'microsoftteams' ||
         acc.appName === 'outlook' ||
         acc.appName === 'OUTLOOK' ||
         acc.appName === 'microsoftteams' ||
         acc.appName === 'MICROSOFT_TEAMS')
    );

    console.log('Google account found:', !!googleAccount);
    console.log('Outlook/Microsoft account found:', !!outlookAccount);

    if (!googleAccount && !outlookAccount) {
      console.log('ERROR: No Google or Outlook account found in Composio response');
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
        // Create new connection with placeholder email that will be updated by discover
        savedConnection = await prisma.composioConnection.create({
          data: {
            userId,
            entityId: userId,
            connectionId: googleAccount.id,
            provider: 'google',
            email: 'Loading...', // Placeholder that will be updated by discover
            status: 'ACTIVE',
            connectedAt: new Date()
          }
        });
        console.log('Connection created:', savedConnection.id);
      } else {
        console.log('Updating existing connection...');
        // Update existing connection but keep the email if it exists
        savedConnection = await prisma.composioConnection.update({
          where: { id: existingConnection.id },
          data: {
            status: 'ACTIVE',
            // Only update email if the existing one looks like a connection ID
            ...(existingConnection.email?.startsWith('ca_') && { email: 'Loading...' }),
            connectedAt: new Date()
          }
        });
        console.log('Connection updated');
      }

      console.log('Triggering calendar discovery...');
      // Run calendar discovery synchronously to update email immediately
      try {
        const discoverResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/calendar/discover`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, provider: 'google', connectionId: savedConnection.id })
        });
        
        if (discoverResponse.ok) {
          const discoverData = await discoverResponse.json();
          console.log('Discovery completed, email:', discoverData.userEmail);
        } else {
          console.error('Discovery failed:', discoverResponse.status);
        }
      } catch (err) {
        console.error('Discovery error:', err);
      }
    }

    // Save Outlook/Microsoft connection if found
    if (outlookAccount) {
      console.log('Saving Outlook/Microsoft account:', outlookAccount.id);

      // Check if this specific connection already exists
      const existingConnection = await prisma.composioConnection.findUnique({
        where: {
          userId_provider_connectionId: {
            userId,
            provider: 'microsoft',
            connectionId: outlookAccount.id
          }
        }
      });

      // Try to get email from Microsoft Graph API
      let userEmail: string | null = null;
      try {
        const accountInfo: any = await composio.connectedAccounts.get(outlookAccount.id);
        let accessToken = accountInfo.data?.access_token || accountInfo.params?.access_token;
        
        if (!accessToken || accessToken === 'REDACTED') {
          const authHeader = accountInfo.data?.headers?.Authorization || accountInfo.params?.headers?.Authorization;
          if (authHeader && authHeader.startsWith('Bearer ')) {
            accessToken = authHeader.substring(7);
          }
        }
        
        if (accessToken && accessToken !== 'REDACTED') {
          const profileResponse = await fetch(
            'https://graph.microsoft.com/v1.0/me',
            {
              headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
              }
            }
          );

          if (profileResponse.ok) {
            const profileData = await profileResponse.json();
            userEmail = profileData.mail || profileData.userPrincipalName;
            console.log('Extracted email from Microsoft profile:', userEmail);
          }
        }
      } catch (emailError) {
        console.error('Error fetching Outlook account email:', emailError);
      }

      if (!existingConnection) {
        // Create new connection
        await prisma.composioConnection.create({
          data: {
            userId,
            entityId: userId,
            connectionId: outlookAccount.id,
            provider: 'microsoft',
            email: userEmail || 'Loading...', // Use placeholder if no email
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
            // Update email if we got one, or if existing looks like connection ID
            ...(userEmail && { email: userEmail }),
            ...(!userEmail && existingConnection.email?.startsWith('ca_') && { email: 'Loading...' }),
            connectedAt: new Date()
          }
        });
      }

      // For Outlook/Microsoft, trigger calendar discovery to get calendars
      console.log('Triggering Outlook calendar discovery...');
      try {
        const savedConnection = await prisma.composioConnection.findUnique({
          where: {
            userId_provider_connectionId: {
              userId,
              provider: 'microsoft',
              connectionId: outlookAccount.id
            }
          }
        });

        if (savedConnection) {
          const discoverResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/calendar/discover`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, provider: 'microsoft', connectionId: savedConnection.id })
          });

          if (discoverResponse.ok) {
            const discoverData = await discoverResponse.json();
            console.log('Outlook discovery completed, calendars found:', discoverData.calendarsFound);
          } else {
            console.error('Outlook discovery failed:', discoverResponse.status);
          }
        }
      } catch (err) {
        console.error('Outlook discovery error:', err);
      }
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
