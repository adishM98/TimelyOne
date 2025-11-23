import { SetupForm } from "@/components/setup-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar, CheckCircle, Shield, Zap, Lock } from "lucide-react"

export default function SetupPage() {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* LEFT: Brand Hero Panel */}
      <div className="hidden lg:flex flex-col justify-center px-12 xl:px-16 bg-gradient-to-br from-primary/5 via-background to-primary/10 border-r">
        <div className="max-w-lg">
          {/* Logo & Tagline */}
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-12 w-12 rounded-xl bg-primary flex items-center justify-center">
                <Calendar className="h-6 w-6 text-primary-foreground" />
              </div>
              <h1 className="text-4xl font-bold">TimelyOne</h1>
            </div>
            <p className="text-xl text-muted-foreground">
              Your personal scheduling hub.
            </p>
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
              <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
                <Calendar className="h-5 w-5 text-primary-foreground" />
              </div>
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
