"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"

export function SetupCheck({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    async function checkAuth() {
      try {
        // Skip auth check for public booking pages
        if (pathname.startsWith("/book/")) {
          setIsChecking(false)
          return
        }

        // Check if user exists in database
        const setupRes = await fetch("/api/setup")
        const setupData = await setupRes.json()
        const userExists = setupData.setupComplete

        // Check if user is authenticated (server-side check for httpOnly cookie)
        const authRes = await fetch("/api/auth/check")
        const authData = await authRes.json()
        const isAuthenticated = authData.authenticated

        // Scenario 1: No user exists (first-time setup)
        if (!userExists) {
          if (pathname !== "/setup") {
            router.push("/setup")
          }
          setIsChecking(false)
          return
        }

        // Scenario 2: User exists but not authenticated
        if (!isAuthenticated) {
          // Allow login and setup pages, redirect others to login
          if (pathname !== "/login" && pathname !== "/setup") {
            router.push("/login")
          } else if (pathname === "/setup") {
            // Setup already complete, go to login
            router.push("/login")
          }
          setIsChecking(false)
          return
        }

        // Scenario 3: User exists and authenticated
        // Redirect login/setup to home, allow all other pages
        if (pathname === "/login" || pathname === "/setup") {
          router.push("/")
        }
        setIsChecking(false)
      } catch (error) {
        console.error("Auth check failed:", error)
        setIsChecking(false)
      }
    }

    checkAuth()
  }, [pathname, router])

  // Show loading while checking
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return <>{children}</>
}
