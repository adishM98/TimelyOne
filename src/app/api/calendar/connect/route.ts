import { NextRequest, NextResponse } from 'next/server';
import { composio } from '@/lib/composio-client';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { provider = 'google' } = await req.json();

    // Validate provider
    if (!['google', 'microsoft'].includes(provider)) {
      return NextResponse.json({
        error: 'Invalid provider. Must be "google" or "microsoft"'
      }, { status: 400 });
    }

    // For now, we'll use a single user setup
    // In production, get userId from session/auth
    const user = await prisma.user.findFirst();

    if (!user) {
      return NextResponse.json({
        error: 'No user found. Please complete setup first.'
      }, { status: 404 });
    }

    const userId = user.id;

    // Get the appropriate auth config ID
    const authConfigId = provider === 'google'
      ? process.env.COMPOSIO_GOOGLE_AUTH_CONFIG_ID
      : process.env.COMPOSIO_MICROSOFT_TEAMS_AUTH_CONFIG_ID;

    if (!authConfigId) {
      return NextResponse.json({
        error: `${provider === 'google' ? 'COMPOSIO_GOOGLE_AUTH_CONFIG_ID' : 'COMPOSIO_MICROSOFT_TEAMS_AUTH_CONFIG_ID'} not configured`
      }, { status: 500 });
    }

    // Initiate connection with Composio
    const connectionRequest = await composio.connectedAccounts.initiate(
      userId, // Your internal user ID becomes Composio entity ID
      authConfigId,
      {
        allowMultiple: true // Allow multiple accounts per provider
      }
    );

    // Return redirect URL for user to authenticate
    return NextResponse.json({
      redirectUrl: connectionRequest.redirectUrl,
      connectionRequestId: connectionRequest.id,
      provider
    });

  } catch (error: any) {
    console.error('Connection initiation error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to initiate connection',
      details: error.response?.data || error
    }, { status: 500 });
  }
}
