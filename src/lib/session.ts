import { cookies } from 'next/headers'
import { prisma } from './prisma'
import { randomBytes } from 'crypto'

const SESSION_COOKIE_NAME = 'session_id'
const SESSION_DURATION_DAYS = 30

/**
 * Creates a new session for the given user
 * @param userId - The ID of the user to create a session for
 * @returns The session token and expiration date
 */
export async function createSession(userId: string) {
  const sessionToken = randomBytes(32).toString('base64url')
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + SESSION_DURATION_DAYS)

  await prisma.session.create({
    data: {
      userId,
      sessionToken,
      expiresAt,
    },
  })

  return { sessionToken, expiresAt }
}

/**
 * Gets the current user from the session cookie
 * @returns The user object if authenticated, null otherwise
 */
export async function getSessionUser() {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!sessionToken) {
    return null
  }

  const session = await prisma.session.findUnique({
    where: { sessionToken },
    include: { user: true },
  })

  if (!session || session.expiresAt < new Date()) {
    // Session expired or doesn't exist
    if (session) {
      // Clean up expired session
      await prisma.session.delete({
        where: { id: session.id },
      }).catch(() => {}) // Ignore errors if session was already deleted
    }
    return null
  }

  return session.user
}

/**
 * Deletes a session by its token
 * @param sessionToken - The session token to delete
 */
export async function deleteSession(sessionToken: string) {
  await prisma.session.delete({
    where: { sessionToken },
  }).catch(() => {}) // Ignore errors if session doesn't exist
}

/**
 * Sets the session cookie in the response
 * @param sessionToken - The session token to store
 * @param expiresAt - When the session expires
 */
export async function setSessionCookie(sessionToken: string, expiresAt: Date) {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: expiresAt,
    path: '/',
  })
}

/**
 * Clears the session cookie
 */
export async function clearSessionCookie() {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  })
}
