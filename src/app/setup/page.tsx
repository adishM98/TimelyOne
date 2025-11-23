import Image from "next/image"
import { SetupForm } from "@/components/setup-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, Shield, Zap, Lock } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"

export default function SetupPage() {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 relative">
      {/* Theme Toggle - Fixed Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      {/* LEFT: Brand Hero Panel */}
      <div className="hidden lg:flex flex-col justify-center px-12 xl:px-16 bg-gradient-to-br from-primary/5 via-background to-primary/10 border-r">
        <div className="max-w-lg">
          {/* Logo & Tagline */}
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-4">
              <Image src="/logo-icon.svg" alt="TimelyOne" width={48} height={48} className="h-12 w-12" />
              <h1 className="text-4xl font-bold">TimelyOne</h1>
            </div>
            <p className="text-xl text-muted-foreground">
              Your personal scheduling hub.
            </p>
          </div>

          {/* Hero Illustration */}
          <div className="my-8 flex justify-center">
            <Image
              src="/illustrations/setup-hero.svg"
              alt="TimelyOne Features"
              width={450}
              height={350}
              className="w-full max-w-lg opacity-90"
              priority
            />
          </div>

          {/* Features List */}
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                <CheckCircle className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Self-hosted & Privacy-first</h3>
                <p className="text-sm text-muted-foreground">
                  Your calendar data stays on your server. Full control, zero tracking.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                <CheckCircle className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Google & Outlook Sync</h3>
                <p className="text-sm text-muted-foreground">
                  Connect multiple calendars. Unified view, seamless management.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                <CheckCircle className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Fast + Minimal</h3>
                <p className="text-sm text-muted-foreground">
                  Built for speed. Single-user architecture, no bloat.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                <CheckCircle className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Personal Booking Links</h3>
                <p className="text-sm text-muted-foreground">
                  Calendly-style scheduling for others to book time with you.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: Form Panel */}
      <div className="flex items-center justify-center p-4 lg:p-8">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="lg:hidden text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Image src="/logo-icon.svg" alt="TimelyOne" width={40} height={40} className="h-10 w-10" />
              <h1 className="text-2xl font-bold">TimelyOne</h1>
            </div>
            <p className="text-sm text-muted-foreground">Your personal scheduling hub</p>
          </div>

          <Card className="shadow-xl rounded-2xl border-border/50 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <CardHeader className="space-y-3 pb-6">
              <div className="text-center space-y-2">
                <CardTitle className="text-3xl font-bold">Welcome to TimelyOne</CardTitle>
                <CardDescription className="text-base">
                  Let's get your personal calendar hub ready.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <SetupForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
