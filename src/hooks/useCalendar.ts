"use client"

import { useState, useCallback, useMemo, useEffect } from "react"
import type { CalendarView, CalendarEvent, ConnectedCalendar } from "@/types/calendar"
import {
  navigateNext,
  navigatePrev,
  getWeekDays,
  getMonthWeeks,
  formatDateRange,
  getEventsForDay,
} from "@/lib/calendar-utils"
import { startOfToday, startOfWeek, startOfMonth, startOfDay, endOfDay, addDays, addMonths } from "date-fns"

export function useCalendar() {
  const [currentDate, setCurrentDate] = useState<Date>(startOfToday())
  const [view, setView] = useState<CalendarView>("week")
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [connectedCalendars, setConnectedCalendars] = useState<ConnectedCalendar[]>([])
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [isEventModalOpen, setIsEventModalOpen] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [isLoadingEvents, setIsLoadingEvents] = useState(false)
  const [isLoadingCalendars, setIsLoadingCalendars] = useState(false)

  // Fetch user on mount
  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch('/api/setup')
        const data = await res.json()
        if (data.user) {
          setUserId(data.user.id)
        }
      } catch (error) {
        console.error('Failed to fetch user:', error)
      }
    }
    fetchUser()
  }, [])

  // Fetch calendars when user changes
  useEffect(() => {
    if (!userId) return

    async function fetchCalendars() {
      try {
        setIsLoadingCalendars(true)
        const res = await fetch(`/api/calendar/connections?userId=${userId}`)
        const data = await res.json()

        if (data.connections) {
          // Transform connections to ConnectedCalendar format
          const calendars: ConnectedCalendar[] = []
          data.connections.forEach((conn: any) => {
            conn.calendars.forEach((cal: any) => {
              calendars.push({
                id: cal.id,
                name: cal.name,
                email: conn.email || '',
                provider: conn.provider,
                color: cal.color || '#3b82f6',
                isVisible: cal.isSelected,
                status: conn.status === 'ACTIVE' ? 'synced' : 'error',
                lastSyncAt: conn.lastSyncAt ? new Date(conn.lastSyncAt) : undefined,
                connectionId: conn.id,
                connectionEmail: conn.email || '',
                eventCount: cal.eventCount
              })
            })
          })
          setConnectedCalendars(calendars)
        }
      } catch (error) {
        console.error('Failed to fetch calendars:', error)
      } finally {
        setIsLoadingCalendars(false)
      }
    }

    fetchCalendars()
  }, [userId])

  // Fetch events function (can be called manually)
  const fetchEvents = useCallback(async () => {
    if (!userId) return

    try {
      setIsLoadingEvents(true)

      // Calculate date range based on view
      let startDate: Date
      let endDate: Date

      if (view === "day") {
        startDate = startOfDay(currentDate)
        endDate = endOfDay(currentDate)
      } else if (view === "week") {
        const weekDays = getWeekDays(currentDate)
        startDate = startOfDay(weekDays[0])
        endDate = endOfDay(weekDays[weekDays.length - 1])
      } else {
        // month - fetch a wider range
        startDate = startOfDay(addDays(startOfMonth(currentDate), -7))
        endDate = endOfDay(addDays(startOfMonth(addMonths(currentDate, 1)), 7))
      }

      const params = new URLSearchParams({
        userId,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      })

      const res = await fetch(`/api/calendar/events?${params}`)
      const data = await res.json()

      if (data.success && data.events) {
        // Transform API events to CalendarEvent format
        const transformedEvents: CalendarEvent[] = data.events.map((evt: any) => ({
          id: evt.id,
          calendarId: evt.calendar.id,
          title: evt.title,
          description: evt.description,
          startTime: new Date(evt.startTime),
          endTime: new Date(evt.endTime),
          isAllDay: evt.isAllDay,
          location: evt.location,
          meetLink: evt.meetLink,
          conferenceData: evt.conferenceData,
          attendees: evt.attendees || [],
          color: evt.calendar.color
        }))

        setEvents(transformedEvents)
      }
    } catch (error) {
      console.error('Failed to fetch events:', error)
    } finally {
      setIsLoadingEvents(false)
    }
  }, [userId, currentDate, view])

  // Fetch events when date range or user changes
  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  // Navigation
  const goToNext = useCallback(() => {
    setCurrentDate(prev => navigateNext(prev, view))
  }, [view])

  const goToPrev = useCallback(() => {
    setCurrentDate(prev => navigatePrev(prev, view))
  }, [view])

  const goToToday = useCallback(() => {
    setCurrentDate(startOfToday())
  }, [])

  // View switching
  const changeView = useCallback((newView: CalendarView) => {
    setView(newView)
    // Date range calculation is handled by the dateRange useMemo
    // No need to adjust currentDate here
  }, [])

  // Event operations
  const addEvent = useCallback(async (event: CalendarEvent) => {
    if (!userId) return

    try {
      const res = await fetch('/api/calendar/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          calendarId: event.calendarId,
          title: event.title,
          description: event.description,
          location: event.location,
          startTime: event.startTime.toISOString(),
          endTime: event.endTime.toISOString(),
          isAllDay: event.isAllDay,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          attendees: event.attendees?.map(a => a.email || a) || [],
          addGoogleMeet: event.addGoogleMeet || false
        })
      })

      const data = await res.json()

      if (data.success && data.event) {
        // Add to local state with transformed data
        const newEvent: CalendarEvent = {
          id: data.event.id,
          calendarId: data.event.calendarId,
          title: data.event.title,
          description: data.event.description,
          startTime: new Date(data.event.startTime),
          endTime: new Date(data.event.endTime),
          isAllDay: data.event.isAllDay,
          location: data.event.location,
          meetLink: data.event.meetLink,
          conferenceData: data.event.conferenceData,
          attendees: data.event.attendees || [],
          color: event.color
        }
        setEvents(prev => [...prev, newEvent])
      } else {
        throw new Error(data.error || 'Failed to create event')
      }
    } catch (error: any) {
      console.error('Failed to add event:', error)
      alert(error.message || 'Failed to create event')
    }
  }, [userId])

  const updateEvent = useCallback(async (eventId: string, updates: Partial<CalendarEvent>) => {
    if (!userId) return

    try {
      const res = await fetch(`/api/calendar/events/${eventId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          title: updates.title,
          description: updates.description,
          location: updates.location,
          startTime: updates.startTime?.toISOString(),
          endTime: updates.endTime?.toISOString(),
          isAllDay: updates.isAllDay,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          attendees: updates.attendees?.map(a => (typeof a === 'string' ? a : a.email)) || undefined
        })
      })

      const data = await res.json()

      if (data.success) {
        // Update local state
        setEvents(prev =>
          prev.map(event =>
            event.id === eventId ? { ...event, ...updates } : event
          )
        )
      } else {
        throw new Error(data.error || 'Failed to update event')
      }
    } catch (error: any) {
      console.error('Failed to update event:', error)
      alert(error.message || 'Failed to update event')
    }
  }, [userId])

  const deleteEvent = useCallback(async (eventId: string) => {
    if (!userId) return

    try {
      const res = await fetch(`/api/calendar/events/${eventId}?userId=${userId}`, {
        method: 'DELETE'
      })

      const data = await res.json()

      if (data.success) {
        // Remove from local state
        setEvents(prev => prev.filter(event => event.id !== eventId))
      } else {
        throw new Error(data.error || 'Failed to delete event')
      }
    } catch (error: any) {
      console.error('Failed to delete event:', error)
      alert(error.message || 'Failed to delete event')
    }
  }, [userId])

  // Calendar visibility
  const toggleCalendarVisibility = useCallback(async (calendarId: string) => {
    // Optimistically update UI
    const calendar = connectedCalendars.find(cal => cal.id === calendarId)
    if (!calendar) return

    const newVisibility = !calendar.isVisible

    setConnectedCalendars(prev =>
      prev.map(cal =>
        cal.id === calendarId ? { ...cal, isVisible: newVisibility } : cal
      )
    )

    // Persist to API
    try {
      const res = await fetch(`/api/calendar/calendars/${calendarId}/visibility`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSelected: newVisibility })
      })

      const data = await res.json()

      if (!data.success) {
        // Revert on failure
        setConnectedCalendars(prev =>
          prev.map(cal =>
            cal.id === calendarId ? { ...cal, isVisible: !newVisibility } : cal
          )
        )
        console.error('Failed to update calendar visibility:', data.error)
      }
    } catch (error) {
      // Revert on error
      setConnectedCalendars(prev =>
        prev.map(cal =>
          cal.id === calendarId ? { ...cal, isVisible: !newVisibility } : cal
        )
      )
      console.error('Failed to update calendar visibility:', error)
    }
  }, [connectedCalendars])

  // Filtered events (only visible calendars)
  const visibleEvents = useMemo(() => {
    const visibleCalendarIds = new Set(
      connectedCalendars.filter(cal => cal.isVisible).map(cal => cal.id)
    )

    return events.filter(event => visibleCalendarIds.has(event.calendarId))
  }, [events, connectedCalendars])

  // Date range for display
  const dateRange = useMemo(() => {
    if (view === "day") {
      return { start: currentDate, end: currentDate }
    }
    if (view === "week") {
      const days = getWeekDays(currentDate)
      return { start: days[0], end: days[days.length - 1] }
    }
    // month
    const weeks = getMonthWeeks(currentDate)
    return {
      start: weeks[0][0],
      end: weeks[weeks.length - 1][6]
    }
  }, [currentDate, view])

  const formattedDateRange = useMemo(() => {
    return formatDateRange(dateRange.start, dateRange.end, view)
  }, [dateRange, view])

  // Event modal handlers
  const openEventModal = useCallback((event?: CalendarEvent) => {
    if (event) {
      setSelectedEvent(event)
    }
    setIsEventModalOpen(true)
  }, [])

  const closeEventModal = useCallback(() => {
    setIsEventModalOpen(false)
    setSelectedEvent(null)
  }, [])

  return {
    // State
    currentDate,
    view,
    events: visibleEvents,
    allEvents: events,
    connectedCalendars,
    selectedEvent,
    isEventModalOpen,
    dateRange,
    formattedDateRange,
    userId,
    isLoadingEvents,
    isLoadingCalendars,

    // Navigation
    goToNext,
    goToPrev,
    goToToday,
    changeView,

    // Event operations
    addEvent,
    updateEvent,
    deleteEvent,
    openEventModal,
    closeEventModal,
    refreshEvents: fetchEvents,

    // Calendar operations
    toggleCalendarVisibility,
    setConnectedCalendars,
  }
}
