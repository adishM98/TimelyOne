export type CalendarView = "day" | "week" | "month"

export interface CalendarEvent {
  id: string
  title: string
  startTime: Date
  endTime: Date
  description?: string
  location?: string
  meetLink?: string  // Google Meet URL
  conferenceData?: {  // Conference details from Google Calendar
    type: 'hangoutsMeet'
    url: string
    meetingCode?: string
    entryPoints?: Array<{
      entryPointType: string
      uri: string
      label?: string
    }>
  }
  attendees?: Array<string | { email: string; name?: string }>
  calendarId: string
  calendarName?: string
  calendarColor?: string
  status?: "confirmed" | "tentative" | "cancelled"
  isAllDay?: boolean
  addGoogleMeet?: boolean  // Flag for creating Google Meet (UI only)
}

export interface TimeSlot {
  date: Date
  hour: number
  minute: number
  isAvailable: boolean
}

export interface ConnectedCalendar {
  id: string
  name: string
  email: string
  provider: "google" | "microsoft"
  color: string
  isVisible: boolean
  lastSyncAt?: Date
  status: "synced" | "syncing" | "error"
  connectionId: string
  connectionEmail: string
  eventCount?: number
}

export interface CalendarSettings {
  startHour: number // Default 0 (12 AM)
  endHour: number   // Default 24 (11:59 PM)
  timeInterval: 30 | 60 // Minutes
  weekStartsOn: 0 | 1 // Sunday or Monday
  defaultView: CalendarView
  workingHours?: {
    start: string // e.g., "09:00"
    end: string   // e.g., "17:00"
  }
}

export interface DragEventData {
  event: CalendarEvent
  originalStartTime: Date
  originalEndTime: Date
}
