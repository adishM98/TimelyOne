"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Calendar, Loader2, Lock, Mail, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import Link from "next/link"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [requiresPassword, setRequiresPassword] = useState<boolean | null>(null)
  const [checkingUser, setCheckingUser] = useState(false)
  const [loading, setLoading] = useState(false)

  // Check if user exists and needs password when email changes
  async function checkUser() {
    if (!email || !email.includes("@")) {
      setRequiresPassword(null)
      return
    }

    setCheckingUser(true)
    try {
      const res = await fetch("/api/auth/check-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })

      const data = await res.json()

      if (!data.exists) {
        toast.error("No account found with this email")
        setRequiresPassword(null)
      } else {
        setRequiresPassword(data.requiresPassword)
      }
    } catch (error) {
      console.error("Check user error:", error)
    } finally {
      setCheckingUser(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!email) {
      toast.error("Please enter your email")
      return
    }

    if (requiresPassword && !password) {
      toast.error("Please enter your password")
      return
    }

    setLoading(true)

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()

      if (res.ok && data.success) {
        toast.success("Login successful!")
        // Force full page reload to ensure cookie is properly set
        window.location.href = "/"
      } else {
        toast.error(data.error || "Failed to login")
      }
    } catch (error) {
      console.error("Login error:", error)
      toast.error("Failed to login")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-12 flex-col justify-between text-white">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-white/10 backdrop-blur-sm rounded-2xl">
              <Calendar className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-bold">TimelyOne</h1>
          </div>

          <div className="space-y-6 mt-16">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-white/10 backdrop-blur-sm rounded-lg mt-1">
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-lg">Self-hosted & Privacy-first</h3>
                <p className="text-blue-100 mt-1">Your calendar data stays on your server. Full control, zero tracking.</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-2 bg-white/10 backdrop-blur-sm rounded-lg mt-1">
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-lg">Google & Outlook Sync</h3>
                <p className="text-blue-100 mt-1">Connect multiple calendars. Unified view, seamless management.</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-2 bg-white/10 backdrop-blur-sm rounded-lg mt-1">
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-lg">Personal Booking Links</h3>
                <p className="text-blue-100 mt-1">Calendly-style scheduling for others to book time with you.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-sm text-blue-200">
          Your personal scheduling hub.
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <Calendar className="h-8 w-8" />
            <span className="text-2xl font-bold">TimelyOne</span>
          </div>

          <Card className="border-2 shadow-xl">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl font-bold">Welcome back</CardTitle>
              <CardDescription>
                Sign in to your TimelyOne account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Email */}
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="john@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={checkUser}
                      className="pl-10"
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                {/* Password (conditional) */}
                {requiresPassword && (
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10"
                        required={requiresPassword}
                        disabled={loading}
                      />
                    </div>
                  </div>
                )}

                {/* Status Message */}
                {checkingUser && (
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Checking account...
                  </p>
                )}

                {requiresPassword === false && (
                  <p className="text-sm text-green-600">
                    No password required - click continue to sign in
                  </p>
                )}

                {/* Submit Button */}
                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={loading || checkingUser || requiresPassword === null}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Continue
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>

                {/* Sign Up Link */}
                <div className="text-center text-sm text-muted-foreground pt-4">
                  Don't have an account?{" "}
                  <Link href="/setup" className="text-primary hover:underline font-medium">
                    Sign up
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>

          <p className="text-xs text-center text-muted-foreground mt-6">
            This setup is one-time only for your TimelyOne instance.
          </p>
        </div>
      </div>
    </div>
  )
}
