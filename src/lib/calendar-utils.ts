import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  eachWeekOfInterval,
  addDays,
  addWeeks,
  addMonths,
  subDays,
  subWeeks,
  subMonths,
  format,
  isSameDay,
  isSameMonth,
  startOfDay,
  endOfDay,
  addMinutes,
  differenceInMinutes,
  isWithinInterval,
  parseISO,
} from "date-fns"
import type { CalendarEvent, TimeSlot } from "@/types/calendar"

/**
 * Get array of days for a week view
 */
export function getWeekDays(date: Date, weekStartsOn: 0 | 1 = 0): Date[] {
  const start = startOfWeek(date, { weekStartsOn })
  const end = endOfWeek(date, { weekStartsOn })
  return eachDayOfInterval({ start, end })
}

/**
 * Get array of weeks for a month view
 */
export function getMonthWeeks(date: Date, weekStartsOn: 0 | 1 = 0): Date[][] {
  const start = startOfWeek(startOfMonth(date), { weekStartsOn })
  const end = endOfWeek(endOfMonth(date), { weekStartsOn })

  const weeks = eachWeekOfInterval(
    { start, end },
    { weekStartsOn }
  )

  return weeks.map(weekStart => {
    return eachDayOfInterval({
      start: weekStart,
      end: endOfWeek(weekStart, { weekStartsOn })
    })
  })
}

/**
 * Generate time slots for a day
 */
export function generateTimeSlots(
  date: Date,
  intervalMinutes: 30 | 60 = 30,
  startHour = 0,
  endHour = 24
): TimeSlot[] {
  const slots: TimeSlot[] = []
  const dayStart = startOfDay(date)

  const totalMinutes = (endHour - startHour) * 60
  const numberOfSlots = totalMinutes / intervalMinutes

  for (let i = 0; i < numberOfSlots; i++) {
    const slotTime = addMinutes(dayStart, startHour * 60 + i * intervalMinutes)
    slots.push({
      date: slotTime,
      hour: slotTime.getHours(),
      minute: slotTime.getMinutes(),
      isAvailable: true, // TODO: Check against existing events
    })
  }

  return slots
}

/**
 * Calculate event position in grid
 */
export function calculateEventPosition(
  event: CalendarEvent,
  containerHeight: number,
  startHour = 0,
  endHour = 24
): { top: number; height: number } {
  const totalMinutes = (endHour - startHour) * 60
  const pixelsPerMinute = containerHeight / totalMinutes

  const eventStart = event.startTime
  const eventEnd = event.endTime

  // Minutes from start of day
  const startMinutes = eventStart.getHours() * 60 + eventStart.getMinutes() - (startHour * 60)
  const duration = differenceInMinutes(eventEnd, eventStart)

  return {
    top: startMinutes * pixelsPerMinute,
    height: Math.max(duration * pixelsPerMinute, 30), // Minimum 30px height
  }
}

/**
 * Get events for a specific day
 */
export function getEventsForDay(events: CalendarEvent[], date: Date): CalendarEvent[] {
  const dayStart = startOfDay(date)
  const dayEnd = endOfDay(date)

  return events.filter(event =>
    isWithinInterval(event.startTime, { start: dayStart, end: dayEnd }) ||
    isWithinInterval(event.endTime, { start: dayStart, end: dayEnd }) ||
    (event.startTime < dayStart && event.endTime > dayEnd)
  )
}

/**
 * Group overlapping events for proper layout
 */
export function groupOverlappingEvents(events: CalendarEvent[]): CalendarEvent[][] {
  if (events.length === 0) return []

  // Sort events by start time
  const sorted = [...events].sort((a, b) =>
    a.startTime.getTime() - b.startTime.getTime()
  )

  const groups: CalendarEvent[][] = []
  let currentGroup: CalendarEvent[] = [sorted[0]]

  for (let i = 1; i < sorted.length; i++) {
    const event = sorted[i]
    const lastInGroup = currentGroup[currentGroup.length - 1]

    // Check if event overlaps with any in current group
    const overlaps = currentGroup.some(e =>
      event.startTime < e.endTime && event.endTime > e.startTime
    )

    if (overlaps) {
      currentGroup.push(event)
    } else {
      groups.push(currentGroup)
      currentGroup = [event]
    }
  }

  groups.push(currentGroup)
  return groups
}

/**
 * Format date range for display
 */
export function formatDateRange(start: Date, end: Date, view: "day" | "week" | "month"): string {
  if (view === "day") {
    return format(start, "EEEE, MMMM d, yyyy")
  }

  if (view === "week") {
    if (isSameMonth(start, end)) {
      return `${format(start, "MMM d")} – ${format(end, "d, yyyy")}`
    }
    return `${format(start, "MMM d")} – ${format(end, "MMM d, yyyy")}`
  }

  // For month view, find the date that's actually in the target month
  // (start/end might be from adjacent months due to week padding)
  const middleDate = new Date(start.getTime() + (end.getTime() - start.getTime()) / 2)
  return format(middleDate, "MMMM yyyy")
}

/**
 * Navigate to next period
 */
export function navigateNext(date: Date, view: "day" | "week" | "month"): Date {
  if (view === "day") return addDays(date, 1)
  if (view === "week") return addWeeks(date, 1)
  return addMonths(date, 1)
}

/**
 * Navigate to previous period
 */
export function navigatePrev(date: Date, view: "day" | "week" | "month"): Date {
  if (view === "day") return subDays(date, 1)
  if (view === "week") return subWeeks(date, 1)
  return subMonths(date, 1)
}

/**
 * Snap time to nearest interval
 */
export function snapToInterval(date: Date, intervalMinutes: number): Date {
  const minutes = date.getMinutes()
  const snappedMinutes = Math.round(minutes / intervalMinutes) * intervalMinutes

  const result = new Date(date)
  result.setMinutes(snappedMinutes)
  result.setSeconds(0)
  result.setMilliseconds(0)

  return result
}

/**
 * Check if two events overlap
 */
export function eventsOverlap(event1: CalendarEvent, event2: CalendarEvent): boolean {
  return (
    event1.startTime < event2.endTime &&
    event1.endTime > event2.startTime
  )
}

/**
 * Get calendar color variants
 */
export const CALENDAR_COLORS = {
  blue: {
    bg: "bg-blue-100 dark:bg-blue-900/40",
    border: "border-blue-500 dark:border-blue-400",
    text: "text-blue-700 dark:text-blue-300",
    hover: "hover:bg-blue-200 dark:hover:bg-blue-800/50",
  },
  green: {
    bg: "bg-green-100 dark:bg-green-900/40",
    border: "border-green-500 dark:border-green-400",
    text: "text-green-700 dark:text-green-300",
    hover: "hover:bg-green-200 dark:hover:bg-green-800/50",
  },
  purple: {
    bg: "bg-purple-100 dark:bg-purple-900/40",
    border: "border-purple-500 dark:border-purple-400",
    text: "text-purple-700 dark:text-purple-300",
    hover: "hover:bg-purple-200 dark:hover:bg-purple-800/50",
  },
  orange: {
    bg: "bg-orange-100 dark:bg-orange-900/40",
    border: "border-orange-500 dark:border-orange-400",
    text: "text-orange-700 dark:text-orange-300",
    hover: "hover:bg-orange-200 dark:hover:bg-orange-800/50",
  },
  pink: {
    bg: "bg-pink-100 dark:bg-pink-900/40",
    border: "border-pink-500 dark:border-pink-400",
    text: "text-pink-700 dark:text-pink-300",
    hover: "hover:bg-pink-200 dark:hover:bg-pink-800/50",
  },
  red: {
    bg: "bg-red-100 dark:bg-red-900/40",
    border: "border-red-500 dark:border-red-400",
    text: "text-red-700 dark:text-red-300",
    hover: "hover:bg-red-200 dark:hover:bg-red-800/50",
  },
}

/**
 * Find all events that conflict with a given event
 */
export function findConflictingEvents(
  targetEvent: CalendarEvent,
  allEvents: CalendarEvent[]
): CalendarEvent[] {
  return allEvents.filter(event => {
    // Don't compare event with itself
    if (event.id === targetEvent.id) return false

    // Only check events from different calendars
    // (same calendar conflicts are expected for moved events)
    return eventsOverlap(targetEvent, event)
  })
}

/**
 * Check if a new event would conflict with existing events
 */
export function hasConflicts(
  newEvent: { startTime: Date; endTime: Date },
  existingEvents: CalendarEvent[],
  excludeEventId?: string
): boolean {
  return existingEvents.some(event => {
    if (event.id === excludeEventId) return false

    const start1 = newEvent.startTime.getTime()
    const end1 = newEvent.endTime.getTime()
    const start2 = event.startTime.getTime()
    const end2 = event.endTime.getTime()

    return (start1 < end2 && end1 > start2)
  })
}

/**
 * Get conflicting time periods
 */
export function getConflictPeriods(
  events: CalendarEvent[]
): Array<{ start: Date; end: Date; events: CalendarEvent[] }> {
  if (events.length === 0) return []

  const sortedEvents = [...events].sort((a, b) =>
    a.startTime.getTime() - b.startTime.getTime()
  )

  const conflicts: Array<{ start: Date; end: Date; events: CalendarEvent[] }> = []

  for (let i = 0; i < sortedEvents.length; i++) {
    const currentEvent = sortedEvents[i]
    const overlapping: CalendarEvent[] = [currentEvent]

    for (let j = i + 1; j < sortedEvents.length; j++) {
      if (eventsOverlap(currentEvent, sortedEvents[j])) {
        overlapping.push(sortedEvents[j])
      }
    }

    if (overlapping.length > 1) {
      const earliestStart = new Date(Math.min(...overlapping.map(e => e.startTime.getTime())))
      const latestEnd = new Date(Math.max(...overlapping.map(e => e.endTime.getTime())))

      conflicts.push({
        start: earliestStart,
        end: latestEnd,
        events: overlapping
      })
    }
  }

  return conflicts
}

/**
 * Check if an event is an all-day event
 */
export function isAllDayEvent(event: CalendarEvent): boolean {
  return event.isAllDay === true
}

/**
 * Filter events to get only all-day events
 */
export function getAllDayEvents(events: CalendarEvent[]): CalendarEvent[] {
  return events.filter(event => isAllDayEvent(event))
}

/**
 * Filter events to get only timed events (not all-day)
 */
export function getTimedEvents(events: CalendarEvent[]): CalendarEvent[] {
  return events.filter(event => !isAllDayEvent(event))
}

/**
 * Get the span information for a multi-day event
 */
export function getMultiDaySpan(event: CalendarEvent): {
  startDate: Date
  endDate: Date
  spanDays: number
} {
  const startDate = startOfDay(event.startTime)
  const endDate = startOfDay(event.endTime)
  const spanDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1

  return {
    startDate,
    endDate,
    spanDays
  }
}

/**
 * Check if an event spans multiple days
 */
export function isMultiDayEvent(event: CalendarEvent): boolean {
  const start = startOfDay(event.startTime)
  const end = startOfDay(event.endTime)
  return !isSameDay(start, end)
}
