"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"

export function SetupCheck({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    // Skip check if already on setup page
    if (pathname === "/setup") {
      setIsChecking(false)
      return
    }

    // Check if setup is complete
    fetch("/api/setup")
      .then((res) => res.json())
      .then((data) => {
        if (!data.setupComplete) {
          router.push("/setup")
        } else {
          setIsChecking(false)
        }
      })
      .catch((error) => {
        console.error("Setup check failed:", error)
        setIsChecking(false)
      })
  }, [pathname, router])

  // Show loading while checking (only for a split second)
  if (isChecking && pathname !== "/setup") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return <>{children}</>
}
