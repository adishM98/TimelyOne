import { Navigation } from "@/components/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CalendarDays } from "lucide-react"

export default function BookingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container py-6 px-4 max-w-4xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Personal Booking Link</h1>
          <p className="text-muted-foreground mt-2">
            Create a personal booking link for others to schedule meetings with you
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Booking Page Settings</CardTitle>
            <CardDescription>
              Customize your booking availability and preferences
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="booking-url">Your Booking URL</Label>
              <div className="flex gap-2">
                <Input
                  id="booking-url"
                  placeholder="your-name"
                  className="flex-1"
                />
                <Button variant="outline">Copy Link</Button>
              </div>
              <p className="text-sm text-muted-foreground">
                https://calendar.app/your-name
              </p>
            </div>

            <div className="space-y-2">
              <Label>Meeting Duration</Label>
              <div className="flex gap-2">
                <Button variant="outline" size="sm">15 min</Button>
                <Button variant="outline" size="sm">30 min</Button>
                <Button variant="outline" size="sm">60 min</Button>
              </div>
            </div>

            <div className="border rounded-lg p-6 text-center text-muted-foreground">
              <CalendarDays className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Booking link configuration coming soon</p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
