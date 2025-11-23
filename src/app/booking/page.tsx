"use client"

import { useState, useEffect } from "react"
import { Navigation } from "@/components/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Copy, Check, Loader2 } from "lucide-react"
import { toast } from "sonner"

// Common timezones for booking links
const COMMON_TIMEZONES = [
  // Americas
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Phoenix', label: 'Phoenix (MST)' },
  { value: 'America/Toronto', label: 'Toronto (ET)' },
  { value: 'America/Vancouver', label: 'Vancouver (PT)' },
  { value: 'America/Mexico_City', label: 'Mexico City' },
  { value: 'America/Sao_Paulo', label: 'São Paulo' },
  { value: 'America/Buenos_Aires', label: 'Buenos Aires' },

  // Europe
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Europe/Berlin', label: 'Berlin (CET)' },
  { value: 'Europe/Amsterdam', label: 'Amsterdam (CET)' },
  { value: 'Europe/Madrid', label: 'Madrid (CET)' },
  { value: 'Europe/Rome', label: 'Rome (CET)' },
  { value: 'Europe/Zurich', label: 'Zurich (CET)' },
  { value: 'Europe/Stockholm', label: 'Stockholm (CET)' },
  { value: 'Europe/Moscow', label: 'Moscow (MSK)' },
  { value: 'Europe/Istanbul', label: 'Istanbul (EET)' },

  // Asia-Pacific
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Asia/Kolkata', label: 'India (IST)' },
  { value: 'Asia/Bangkok', label: 'Bangkok (ICT)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong (HKT)' },
  { value: 'Asia/Shanghai', label: 'Shanghai (CST)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Seoul', label: 'Seoul (KST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEDT)' },
  { value: 'Australia/Melbourne', label: 'Melbourne (AEDT)' },
  { value: 'Australia/Brisbane', label: 'Brisbane (AEST)' },
  { value: 'Australia/Perth', label: 'Perth (AWST)' },
  { value: 'Pacific/Auckland', label: 'Auckland (NZDT)' },

  // Africa
  { value: 'Africa/Cairo', label: 'Cairo (EET)' },
  { value: 'Africa/Johannesburg', label: 'Johannesburg (SAST)' },
  { value: 'Africa/Lagos', label: 'Lagos (WAT)' },

  // UTC
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
]

interface Calendar {
  id: string
  name: string
  color: string
  provider: string
  email: string
}

interface BookingLink {
  id: string
  slug: string
  title: string
  description: string | null
  calendarId: string
  durations: number[]
  defaultDuration: number
  bufferTime: number
  timezone: string
  isActive: boolean
  calendar: Calendar
}

export default function BookingPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [calendars, setCalendars] = useState<Calendar[]>([])
  const [bookingLink, setBookingLink] = useState<BookingLink | null>(null)
  const [copied, setCopied] = useState(false)

  // Form state
  const [slug, setSlug] = useState("")
  const [title, setTitle] = useState("Book a Meeting")
  const [description, setDescription] = useState("")
  const [calendarId, setCalendarId] = useState("")
  const [selectedDurations, setSelectedDurations] = useState([30])
  const [timezone, setTimezone] = useState("")
  const [isActive, setIsActive] = useState(true)

  // Fetch data on mount
  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setIsLoading(true)

      // Fetch user
      const userRes = await fetch('/api/setup')
      const userData = await userRes.json()

      if (!userData.user) {
        toast.error('User not found. Please complete setup.')
        return
      }

      // Fetch calendars
      const calRes = await fetch(`/api/calendar/connections?userId=${userData.user.id}`)
      const calData = await calRes.json()

      const cals: Calendar[] = []
      calData.connections?.forEach((conn: any) => {
        conn.calendars.forEach((cal: any) => {
          // Only include selected/enabled calendars
          if (cal.isSelected) {
            cals.push({
              id: cal.id,
              name: cal.name,
              color: cal.color || '#3b82f6',
              provider: conn.provider,
              email: conn.email || ''
            })
          }
        })
      })
      setCalendars(cals)

      // Fetch existing booking link
      const linkRes = await fetch('/api/booking-link')
      const linkData = await linkRes.json()

      if (linkData.success && linkData.bookingLink) {
        const link = linkData.bookingLink
        setBookingLink(link)
        setSlug(link.slug)
        setTitle(link.title)
        setDescription(link.description || "")
        setCalendarId(link.calendarId)
        setSelectedDurations(link.durations)
        setTimezone(link.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone)
        setIsActive(link.isActive)
      } else if (cals.length > 0) {
        // Set default calendar and timezone
        setCalendarId(cals[0].id)
        setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone)
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
      toast.error('Failed to load booking link settings')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    if (!slug || !calendarId || !timezone) {
      toast.error('Please fill in all required fields')
      return
    }

    try {
      setIsSaving(true)

      const res = await fetch('/api/booking-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          title,
          description,
          calendarId,
          durations: selectedDurations,
          defaultDuration: selectedDurations[0],
          bufferTime: 0,
          timezone,
          isActive
        })
      })

      const data = await res.json()

      if (data.success) {
        setBookingLink(data.bookingLink)
        toast.success('Booking link saved successfully!')
      } else {
        toast.error(data.error || 'Failed to save booking link')
      }
    } catch (error) {
      console.error('Save error:', error)
      toast.error('Failed to save booking link')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCopyLink = () => {
    const url = `${window.location.origin}/book/${slug}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    toast.success('Booking link copied!')
    setTimeout(() => setCopied(false), 2000)
  }

  const toggleDuration = (duration: number) => {
    if (selectedDurations.includes(duration)) {
      if (selectedDurations.length > 1) {
        setSelectedDurations(selectedDurations.filter(d => d !== duration))
      }
    } else {
      setSelectedDurations([...selectedDurations, duration].sort((a, b) => a - b))
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="container py-6 px-4 max-w-4xl">
          <div className="text-center py-12">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </main>
      </div>
    )
  }

  if (calendars.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="container py-6 px-4 max-w-4xl">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-6">
                <p className="text-muted-foreground mb-4">
                  You need to connect a calendar before creating a booking link.
                </p>
                <Button asChild>
                  <a href="/connections">Connect Calendar</a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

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

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Booking Page Settings</CardTitle>
              <CardDescription>
                Customize your booking availability and preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Booking URL */}
              <div className="space-y-2">
                <Label htmlFor="booking-url">Your Booking URL *</Label>
                <div className="flex gap-2">
                  <Input
                    id="booking-url"
                    placeholder="your-name"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    className="flex-1"
                  />
                  <Button
                    variant="outline"
                    onClick={handleCopyLink}
                    disabled={!slug}
                  >
                    {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                    {copied ? 'Copied!' : 'Copy Link'}
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  {typeof window !== 'undefined' ? window.location.origin : ''}/book/{slug || 'your-name'}
                </p>
              </div>

              {/* Page Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Page Title</Label>
                <Input
                  id="title"
                  placeholder="Book a Meeting"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  placeholder="Let's discuss your project..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                />
              </div>

              {/* Calendar Selection */}
              <div className="space-y-2">
                <Label htmlFor="calendar">Save Bookings To *</Label>
                <Select value={calendarId} onValueChange={setCalendarId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select calendar" />
                  </SelectTrigger>
                  <SelectContent>
                    {calendars.map((cal) => (
                      <SelectItem key={cal.id} value={cal.id}>
                        <div className="flex items-center gap-2">
                          <div
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: cal.color }}
                          />
                          <span>{cal.name}</span>
                          <span className="text-xs text-muted-foreground">
                            ({cal.provider})
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  Meetings booked through your link will be added to this calendar
                </p>
              </div>

              {/* Timezone Selection */}
              <div className="space-y-2">
                <Label htmlFor="timezone">Your Timezone *</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select your timezone" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {COMMON_TIMEZONES.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  Guests will see available times in their local timezone
                </p>
              </div>

              {/* Meeting Durations */}
              <div className="space-y-2">
                <Label>Meeting Duration Options</Label>
                <div className="flex gap-2">
                  {[15, 30, 60].map((duration) => (
                    <Button
                      key={duration}
                      variant={selectedDurations.includes(duration) ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleDuration(duration)}
                    >
                      {duration} min
                    </Button>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  Guests can choose from these duration options
                </p>
              </div>

              {/* Active Toggle */}
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="active" className="text-base">Active</Label>
                  <div className="text-sm text-muted-foreground">
                    {isActive ? 'Your booking link is active and accepting bookings' : 'Your booking link is disabled'}
                  </div>
                </div>
                <Switch
                  id="active"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                />
              </div>

              {/* Save Button */}
              <Button
                onClick={handleSave}
                disabled={isSaving || !slug || !calendarId || !timezone}
                className="w-full"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Settings'
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
