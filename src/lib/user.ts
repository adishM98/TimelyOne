import { prisma } from "./prisma"
import { User } from "@prisma/client"

/**
 * Get the current user (single-user mode)
 * In single-user self-hosted mode, there is only one user in the database
 */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const user = await prisma.user.findFirst()
    return user
  } catch (error) {
    console.error("Error fetching current user:", error)
    return null
  }
}

/**
 * Check if setup is complete
 */
export async function isSetupComplete(): Promise<boolean> {
  try {
    const user = await prisma.user.findFirst()
    return !!user
  } catch (error) {
    console.error("Error checking setup status:", error)
    return false
  }
}
