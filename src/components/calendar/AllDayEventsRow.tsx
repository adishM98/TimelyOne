"use client"

import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { CALENDAR_COLORS } from "@/lib/calendar-utils"
import type { CalendarEvent } from "@/types/calendar"

interface AllDayEventsRowProps {
  events: CalendarEvent[]
  days: Date[]
  onEventClick: (event: CalendarEvent) => void
  view: "day" | "week"
}

export function AllDayEventsRow({
  events,
  days,
  onEventClick,
  view,
}: AllDayEventsRowProps) {
  if (events.length === 0) return null

  // Group events by day for proper placement
  const eventsByDay = days.map(day => {
    const dayStart = new Date(day)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(day)
    dayEnd.setHours(23, 59, 59, 999)

    return events.filter(event => {
      const eventStart = new Date(event.startTime)
      eventStart.setHours(0, 0, 0, 0)
      const eventEnd = new Date(event.endTime)
      eventEnd.setHours(0, 0, 0, 0)

      return (
        (eventStart <= dayStart && eventEnd >= dayStart) ||
        (eventStart >= dayStart && eventStart <= dayEnd)
      )
    })
  })

  const maxEventsInAnyDay = Math.max(...eventsByDay.map(dayEvents => dayEvents.length), 1)

  return (
    <div className="border-b bg-muted/10">
      <div className={`grid ${view === "week" ? "grid-cols-[60px_repeat(7,1fr)]" : "grid-cols-1"} min-h-[60px] max-h-[120px]`}>
        {view === "week" && (
          <div className="border-r bg-muted/20 p-2 flex items-center justify-center">
            <span className="text-xs text-muted-foreground font-medium">All Day</span>
          </div>
        )}

        {view === "day" && (
          <div className="p-2 border-b bg-muted/20">
            <span className="text-xs text-muted-foreground font-medium">All Day Events</span>
          </div>
        )}

        {view === "week" && eventsByDay.map((dayEvents, dayIndex) => (
          <div
            key={dayIndex}
            className="border-r last:border-r-0 p-1 space-y-1 overflow-y-auto"
          >
            {dayEvents.map((event) => {
              const colorKey = (event.calendarColor || "blue") as keyof typeof CALENDAR_COLORS
              const colors = CALENDAR_COLORS[colorKey] || CALENDAR_COLORS.blue

              return (
                <Badge
                  key={event.id}
                  variant="outline"
                  className={`
                    w-full justify-start text-xs cursor-pointer truncate
                    border-l-4 ${colors.bg} ${colors.hover}
                  `}
                  style={{
                    borderLeftColor: event.calendarColor || "#3b82f6",
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    onEventClick(event)
                  }}
                >
                  <span className="truncate font-medium">{event.title}</span>
                </Badge>
              )
            })}
          </div>
        ))}

        {view === "day" && (
          <div className="p-2 space-y-1 overflow-y-auto">
            {events.map((event) => {
              const colorKey = (event.calendarColor || "blue") as keyof typeof CALENDAR_COLORS
              const colors = CALENDAR_COLORS[colorKey] || CALENDAR_COLORS.blue

              return (
                <Badge
                  key={event.id}
                  variant="outline"
                  className={`
                    w-full justify-start text-xs cursor-pointer truncate
                    border-l-4 ${colors.bg} ${colors.hover}
                  `}
                  style={{
                    borderLeftColor: event.calendarColor || "#3b82f6",
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    onEventClick(event)
                  }}
                >
                  <span className="truncate font-medium">{event.title}</span>
                </Badge>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
