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

        // Check if setup is required (no users exist)
        const setupRes = await fetch("/api/setup")
        const setupData = await setupRes.json()
        const setupRequired = setupData.setupRequired

        // Check if user is authenticated
        const authRes = await fetch("/api/auth/check")
        const authData = await authRes.json()
        const isAuthenticated = authData.authenticated

        // Scenario 1: No users exist (first-time setup)
        if (setupRequired) {
          if (pathname !== "/setup") {
            router.push("/setup")
          }
          setIsChecking(false)
          return
        }

        // Scenario 2: Users exist but current user not authenticated
        if (!isAuthenticated) {
          // Allow login and setup pages, redirect others to login
          if (pathname !== "/login" && pathname !== "/setup") {
            router.push("/login")
          } else if (pathname === "/setup") {
            // Setup no longer required, go to login
            router.push("/login")
          }
          setIsChecking(false)
          return
        }

        // Scenario 3: User authenticated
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
