import { NextResponse } from 'next/server'
import { getSessionUser } from './session'
import { User } from '@prisma/client'

/**
 * Requires authentication for an API route
 * Returns the authenticated user or an error response
 *
 * Usage:
 * ```typescript
 * const userOrError = await requireAuth()
 * if (isAuthError(userOrError)) return userOrError
 * const user = userOrError
 * ```
 */
export async function requireAuth(): Promise<User | NextResponse> {
  const user = await getSessionUser()

  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized - Please log in' },
      { status: 401 }
    )
  }

  return user
}

/**
 * Type guard to check if the result from requireAuth is an error response
 * @param result - The result from requireAuth
 * @returns true if the result is an error response (NextResponse)
 */
export function isAuthError(result: User | NextResponse): result is NextResponse {
  return result instanceof NextResponse
}
