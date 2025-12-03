import { prisma } from "./prisma"
import { User } from "@prisma/client"
import { getSessionUser } from "./session"

/**
 * Get the current authenticated user from session
 */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const user = await getSessionUser()
    return user
  } catch (error) {
    console.error("Error fetching current user:", error)
    return null
  }
}

/**
 * Check if setup is complete (at least one user exists)
 */
export async function isSetupComplete(): Promise<boolean> {
  try {
    const count = await prisma.user.count()
    return count > 0
  } catch (error) {
    console.error("Error checking setup status:", error)
    return false
  }
}
