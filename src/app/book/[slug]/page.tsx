"use client"

import { useState, useEffect, use } from "react"
import Image from "next/image"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { CalendarDays, Clock, User, Mail, MessageSquare, Check, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { formatInTimeZone, toZonedTime } from "date-fns-tz"
import { toast } from "sonner"
import { ThemeToggle } from "@/components/theme-toggle"

// Common timezone abbreviations mapping
const TIMEZONE_ABBR_MAP: Record<string, string> = {
  'Asia/Kolkata': 'IST',
  'Asia/Calcutta': 'IST',
  'America/New_York': 'EST',
  'America/Chicago': 'CST',
  'America/Denver': 'MST',
  'America/Los_Angeles': 'PST',
  'America/Phoenix': 'MST',
  'Europe/London': 'GMT',
  'Europe/Paris': 'CET',
  'Europe/Berlin': 'CET',
  'Asia/Tokyo': 'JST',
  'Asia/Shanghai': 'CST',
  'Asia/Singapore': 'SGT',
  'Asia/Dubai': 'GST',
  'Australia/Sydney': 'AEDT',
  'Pacific/Auckland': 'NZDT',
  'America/Toronto': 'EST',
  'America/Vancouver': 'PST',
}

interface BookingPageProps {
  params: Promise<{ slug: string }>
}

export default function PublicBookingPage({ params }: BookingPageProps) {
  const { slug } = use(params)
  const [isLoading, setIsLoading] = useState(true)
  const [bookingLink, setBookingLink] = useState<any>(null)
  const [selectedDate, setSelectedDate] = useState<Date>()
  const [selectedDuration, setSelectedDuration] = useState<number>(30)
  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [selectedTime, setSelectedTime] = useState<string>("")
  const [guestName, setGuestName] = useState("")
  const [guestEmail, setGuestEmail] = useState("")
  const [guestNotes, setGuestNotes] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [bookingConfirmed, setBookingConfirmed] = useState(false)
  const [meetLink, setMeetLink] = useState("")
  const [visitorTimezone, setVisitorTimezone] = useState<string>("UTC")
  const [visitorTimezoneAbbr, setVisitorTimezoneAbbr] = useState<string>("UTC")

  // Detect visitor timezone on mount
  useEffect(() => {
    const detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone
    setVisitorTimezone(detectedTz)

    // Get timezone abbreviation - use mapping first, fallback to Intl API
    const abbr = TIMEZONE_ABBR_MAP[detectedTz] ||
      new Date().toLocaleTimeString('en-US', {
        timeZoneName: 'short',
        timeZone: detectedTz
      }).split(' ').pop() || detectedTz
    setVisitorTimezoneAbbr(abbr)
  }, [])

  // Helper: Get initials from name
  const getInitials = (name: string) => {
    return name?.charAt(0)?.toUpperCase() || '?'
  }

  // Helper: Generate consistent color from name
  const getAvatarColor = (name: string) => {
    const colors = [
      'bg-blue-500', 'bg-green-500', 'bg-purple-500',
      'bg-orange-500', 'bg-pink-500', 'bg-teal-500'
    ]
    const index = (name?.charCodeAt(0) || 0) % colors.length
    return colors[index]
  }

  // Helper: Get timezone abbreviation from timezone string
  const getTimezoneAbbr = (timezone: string) => {
    // Check mapping first
    if (TIMEZONE_ABBR_MAP[timezone]) {
      return TIMEZONE_ABBR_MAP[timezone]
    }

    // Fallback to Intl API
    try {
      const abbr = new Date().toLocaleTimeString('en-US', {
        timeZoneName: 'short',
        timeZone: timezone
      }).split(' ').pop() || timezone

      // If it returns GMT+X:XX, keep it as is
      return abbr
    } catch {
      return timezone
    }
  }

  useEffect(() => {
    fetchBookingLink()
  }, [slug])

  useEffect(() => {
    if (selectedDate) {
      fetchAvailability()
    }
  }, [selectedDate, selectedDuration])

  const fetchBookingLink = async () => {
    try {
      const res = await fetch(`/api/booking-link/${slug}`)
      const data = await res.json()

      if (data.success) {
        setBookingLink(data.bookingLink)
        setSelectedDuration(data.bookingLink.defaultDuration)
      } else {
        toast.error('Booking link not found')
      }
    } catch (error) {
      toast.error('Failed to load booking page')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchAvailability = async () => {
    if (!selectedDate) return

    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd')
      const res = await fetch(
        `/api/booking-link/${slug}/availability?date=${dateStr}&duration=${selectedDuration}`
      )
      const data = await res.json()

      if (data.success) {
        setAvailableSlots(data.availableSlots)
      }
    } catch (error) {
      console.error('Failed to fetch availability:', error)
    }
  }

  const handleBook = async () => {
    if (!selectedDate || !selectedTime || !guestName || !guestEmail) {
      toast.error('Please fill in all required fields')
      return
    }

    try {
      setIsSubmitting(true)

      const [hours, minutes] = selectedTime.split(':').map(Number)
      const startTime = new Date(selectedDate)
      startTime.setHours(hours, minutes, 0, 0)

      const res = await fetch(`/api/booking-link/${slug}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestName,
          guestEmail,
          guestNotes,
          startTime: startTime.toISOString(),
          duration: selectedDuration
        })
      })

      const data = await res.json()

      if (data.success) {
        setBookingConfirmed(true)
        setMeetLink(data.booking.meetLink)
        toast.success('Booking confirmed!')
      } else {
        toast.error(data.error || 'Failed to create booking')
      }
    } catch (error) {
      console.error('Booking error:', error)
      toast.error('Failed to create booking')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!bookingLink) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Booking Link Not Found</CardTitle>
            <CardDescription>
              This booking link doesn't exist or has been disabled.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (bookingConfirmed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4 relative">
        {/* Theme Toggle - Fixed Top Right */}
        <div className="fixed top-4 right-4 z-50">
          <ThemeToggle />
        </div>

        <Card className="max-w-lg w-full rounded-xl shadow-lg">
          <CardHeader className="pb-4">
            {/* Success Illustration */}
            <div className="flex items-center justify-center mb-6">
              <Image
                src="/illustrations/booking-success.svg"
                alt="Booking Confirmed"
                width={200}
                height={200}
                className="w-48 h-48"
              />
            </div>
            <CardTitle className="text-center text-2xl font-bold">Booking Confirmed!</CardTitle>
            <CardDescription className="text-center text-base">
              Your meeting with {bookingLink.ownerName} has been scheduled
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Meeting Details */}
            <div className="rounded-xl bg-primary/5 border border-primary/20 p-5 space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <CalendarDays className="h-5 w-5 text-primary" />
                <span className="font-semibold">Meeting Details</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-sm text-muted-foreground">Date</span>
                  <span className="text-sm font-medium text-right">{format(selectedDate!, 'EEEE, MMMM d, yyyy')}</span>
                </div>
                <div className="flex justify-between items-start">
                  <span className="text-sm text-muted-foreground">Time</span>
                  <div className="text-right">
                    <div className="text-sm font-medium">{selectedTime} {visitorTimezoneAbbr}</div>
                    {visitorTimezone !== bookingLink.timezone && (
                      <div className="text-xs text-muted-foreground">
                        ({selectedTime} {getTimezoneAbbr(bookingLink.timezone)} host time)
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex justify-between items-start">
                  <span className="text-sm text-muted-foreground">Duration</span>
                  <span className="text-sm font-medium">{selectedDuration} minutes</span>
                </div>
              </div>
            </div>

            {/* Google Meet Link */}
            {meetLink && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Google Meet Video Conference</Label>
                <div className="flex gap-2">
                  <Input
                    value={meetLink}
                    readOnly
                    className="flex-1 text-sm bg-muted/50"
                  />
                  <Button
                    variant="default"
                    onClick={() => window.open(meetLink, '_blank')}
                    className="px-6"
                  >
                    Join
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  The meeting link has been included in your calendar invitation
                </p>
              </div>
            )}

            {/* What's Next Section */}
            <div className="rounded-xl bg-muted/50 border p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary" />
                <p className="text-sm font-semibold">What's next?</p>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1.5 ml-6">
                <li className="list-disc">A calendar invitation has been sent to <span className="font-medium text-foreground">{guestEmail}</span></li>
                <li className="list-disc">You'll receive a confirmation email shortly</li>
                <li className="list-disc">The meeting will appear in your calendar automatically</li>
              </ul>
            </div>

            {/* Footer */}
            <div className="pt-4 text-center">
              <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                Powered by <Image src="/logo-icon.svg" alt="TimelyOne" width={16} height={16} className="inline-block h-4 w-4" /> <span className="font-medium">TimelyOne</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4 relative">
      {/* Theme Toggle - Fixed Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        {/* Host Profile Header */}
        <div className="mb-6">
          <div className="flex items-start gap-4 mb-4">
            <Avatar className={`h-14 w-14 ${getAvatarColor(bookingLink.ownerName)}`}>
              <AvatarFallback className="text-white text-lg font-semibold">
                {getInitials(bookingLink.ownerName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h1 className="text-2xl font-bold mb-1">{bookingLink.title}</h1>
              <p className="text-sm text-muted-foreground mb-2">
                with {bookingLink.ownerName}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="font-normal">
                  <Clock className="h-3 w-3 mr-1" />
                  {bookingLink.defaultDuration} min
                </Badge>
                <Badge variant="secondary" className="font-normal">
                  Google Meet
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {visitorTimezone === bookingLink.timezone ? (
                    `${getTimezoneAbbr(bookingLink.timezone)}`
                  ) : (
                    <>
                      Your timezone: {visitorTimezoneAbbr} • Host timezone: {getTimezoneAbbr(bookingLink.timezone)}
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>
          {bookingLink.description && (
            <p className="text-sm text-muted-foreground pl-[72px]">
              {bookingLink.description}
            </p>
          )}
        </div>

        <Separator className="mb-6" />

        <div className="grid md:grid-cols-2 gap-4">
          {/* Left Column: Date & Duration Selection */}
          <Card className="rounded-xl shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold">Select Date & Time</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Duration Options */}
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Duration</Label>
                <div className="flex gap-2 flex-wrap">
                  {bookingLink.durations.map((duration: number) => (
                    <Button
                      key={duration}
                      variant={selectedDuration === duration ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setSelectedDuration(duration)
                        setSelectedTime("") // Reset time selection
                      }}
                      className="transition-all hover:scale-105"
                    >
                      <Clock className="h-3 w-3 mr-1" />
                      {duration} min
                    </Button>
                  ))}
                </div>
              </div>

              {/* Calendar */}
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Select Date</Label>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    setSelectedDate(date)
                    setSelectedTime("") // Reset time selection when date changes
                  }}
                  disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                  className="rounded-xl border shadow-sm"
                />
              </div>

              {/* Available Time Slots */}
              {selectedDate && (
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Available Times</Label>
                  <p className="text-xs text-muted-foreground mb-2">
                    {visitorTimezone === bookingLink.timezone
                      ? `Times shown in ${getTimezoneAbbr(bookingLink.timezone)}`
                      : `Times shown in your timezone (${visitorTimezoneAbbr})`
                    }
                  </p>
                  <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto p-1">
                    {availableSlots.length > 0 ? (
                      availableSlots.map((slot) => (
                        <Button
                          key={slot}
                          variant={selectedTime === slot ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedTime(slot)}
                          className="rounded-full transition-all hover:scale-105 hover:shadow-sm"
                        >
                          {slot}
                        </Button>
                      ))
                    ) : (
                      <p className="col-span-3 text-sm text-muted-foreground text-center py-4">
                        No available slots for this date
                      </p>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Right Column: Guest Information */}
          <Card className="rounded-xl shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold">Your Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Name + Email inline on desktop */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-sm font-medium">Name *</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="name"
                      placeholder="John Doe"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="pl-10 h-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-sm font-medium">Email *</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="john@example.com"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="pl-10 h-10"
                      pattern="[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Notes - Full width */}
              <div className="space-y-1.5">
                <Label htmlFor="notes" className="text-sm font-medium">Additional Notes <span className="text-muted-foreground font-normal">(Optional)</span></Label>
                <div className="relative">
                  <MessageSquare className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Textarea
                    id="notes"
                    placeholder="What would you like to discuss?"
                    value={guestNotes}
                    onChange={(e) => setGuestNotes(e.target.value)}
                    className="pl-10 min-h-20 resize-none"
                  />
                </div>
              </div>

              {/* Dynamic Booking Summary */}
              {selectedDate && selectedTime && (
                <div className="rounded-xl border-2 border-primary/20 bg-primary/5 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <CalendarDays className="h-5 w-5 text-primary" />
                    <span className="font-semibold text-sm">Meeting Summary</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-muted-foreground">Duration:</span>
                      <span className="font-medium">{selectedDuration} minutes</span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-muted-foreground">Date:</span>
                      <span className="font-medium text-right">{format(selectedDate, 'EEEE, MMM d, yyyy')}</span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-muted-foreground">Time:</span>
                      <div className="text-right">
                        <div className="font-medium">{selectedTime} {visitorTimezoneAbbr}</div>
                        {visitorTimezone !== bookingLink.timezone && (
                          <div className="text-xs text-muted-foreground">
                            ({selectedTime} {getTimezoneAbbr(bookingLink.timezone)} host time)
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* CTA Button - Larger, more prominent */}
              <Button
                onClick={handleBook}
                disabled={isSubmitting || !selectedDate || !selectedTime || !guestName || !guestEmail}
                className="w-full h-12 text-base font-semibold rounded-xl shadow-sm hover:shadow-md transition-all"
                size="lg"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Creating your booking...
                  </>
                ) : (
                  'Confirm Booking'
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            Powered by <Image src="/logo-icon.svg" alt="TimelyOne" width={16} height={16} className="inline-block h-4 w-4" /> <span className="font-medium">TimelyOne</span>
          </p>
        </div>
      </div>
    </div>
  )
}
