"use client"

import { format, isSameDay } from "date-fns"
import { useMemo } from "react"
import { EventCard } from "./EventCard"
import { DraggableEventCard } from "./DraggableEventCard"
import { DroppableTimeSlot } from "./DroppableTimeSlot"
import { AllDayEventsRow } from "./AllDayEventsRow"
import type { CalendarEvent } from "@/types/calendar"
import { calculateEventPosition, getEventsForDay, findConflictingEvents, getAllDayEvents, getTimedEvents } from "@/lib/calendar-utils"

interface DayViewProps {
  currentDate: Date
  events: CalendarEvent[]
  onEventClick: (event: CalendarEvent) => void
  onSlotClick: (date: Date) => void
  enableDragDrop?: boolean
}

const HOURS = Array.from({ length: 24 }, (_, i) => i)
const GRID_HEIGHT = 1440 // 24 hours * 60 pixels per hour

export function DayView({
  currentDate,
  events,
  onEventClick,
  onSlotClick,
  enableDragDrop = false,
}: DayViewProps) {
  const dayEvents = getEventsForDay(events, currentDate)
  const allDayEvents = getAllDayEvents(dayEvents)
  const timedEvents = getTimedEvents(dayEvents)
  const today = new Date()
  const isToday = isSameDay(currentDate, today)
  const currentHour = isToday ? new Date().getHours() : null

  // Detect conflicts for all events
  const eventConflicts = useMemo(() => {
    const conflicts = new Set<string>()
    events.forEach(event => {
      const conflicting = findConflictingEvents(event, events)
      if (conflicting.length > 0) {
        conflicts.add(event.id)
      }
    })
    return conflicts
  }, [events])

  const handleSlotClick = (hour: number) => {
    const slotTime = new Date(currentDate)
    slotTime.setHours(hour, 0, 0, 0)
    onSlotClick(slotTime)
  }

  // Get current time marker position
  const getCurrentTimeMarkerPosition = () => {
    if (!isToday) return null

    const now = new Date()
    const hours = now.getHours()
    const minutes = now.getMinutes()
    const totalMinutes = hours * 60 + minutes
    const position = (totalMinutes / (24 * 60)) * GRID_HEIGHT

    return position
  }

  const currentTimePosition = getCurrentTimeMarkerPosition()

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* Day header */}
      <div className="border-b bg-muted/30 sticky top-0 z-10">
        <div className="p-4 text-center">
          <div className="text-xs font-medium text-muted-foreground uppercase">
            {format(currentDate, "EEEE")}
          </div>
          <div className={`text-3xl font-semibold mt-1 ${isToday ? "text-primary" : ""}`}>
            {format(currentDate, "MMMM d, yyyy")}
          </div>
        </div>
      </div>

      {/* All-day events row */}
      <AllDayEventsRow
        events={allDayEvents}
        days={[currentDate]}
        onEventClick={onEventClick}
        view="day"
      />

      {/* Time grid */}
      <div className="flex-1 overflow-auto">
        <div className="grid grid-cols-[80px_1fr] relative" style={{ height: GRID_HEIGHT }}>
          {/* Time labels column */}
          <div className="border-r border-border/50 bg-muted/20 sticky left-0 z-10">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className={`h-[60px] border-b border-border/50 px-3 text-right ${
                  currentHour === hour ? "bg-primary/10 border-l-2 border-l-primary" : ""
                }`}
              >
                <span className={`text-sm font-medium ${
                  currentHour === hour ? "text-primary" : "text-muted-foreground"
                }`}>
                  {hour === 0 ? "12 AM" : hour < 12 ? `${hour} AM` : hour === 12 ? "12 PM" : `${hour - 12} PM`}
                </span>
              </div>
            ))}
          </div>

          {/* Day column with time slots */}
          <div className={`relative ${isToday ? "bg-primary/5" : ""}`}>
            {/* Hour slots */}
            {HOURS.map((hour) =>
              enableDragDrop ? (
                <DroppableTimeSlot
                  key={hour}
                  date={currentDate}
                  hour={hour}
                  onClick={() => handleSlotClick(hour)}
                />
              ) : (
                <div
                  key={hour}
                  className={`h-[60px] border-b border-border/50 hover:bg-accent/50 cursor-pointer transition-colors ${
                    currentHour === hour ? "bg-primary/5 border-l-2 border-l-primary" : ""
                  }`}
                  onClick={() => handleSlotClick(hour)}
                />
              )
            )}

            {/* Current time marker */}
            {currentTimePosition !== null && (
              <div
                className="absolute left-0 right-0 z-20 pointer-events-none"
                style={{ top: `${currentTimePosition}px` }}
              >
                <div className="flex items-center">
                  <div className="w-3 h-3 rounded-full bg-red-500 -ml-1.5" />
                  <div className="flex-1 h-0.5 bg-red-500" />
                </div>
              </div>
            )}

            {/* Events overlay */}
            <div className="absolute inset-0 pointer-events-none px-2">
              <div className="relative h-full">
                {timedEvents.map((event, index) => {
                  const { top, height } = calculateEventPosition(
                    event,
                    GRID_HEIGHT
                  )
                  const hasConflict = eventConflicts.has(event.id)

                  if (enableDragDrop) {
                    return (
                      <DraggableEventCard
                        key={`${event.id}-${index}`}
                        event={event}
                        style={{ top: `${top}px`, height: `${height}px` }}
                        onClick={() => onEventClick(event)}
                      />
                    )
                  }

                  return (
                    <EventCard
                      key={`${event.id}-${index}`}
                      event={event}
                      style={{ top: `${top}px`, height: `${height}px` }}
                      onClick={() => onEventClick(event)}
                      hasConflict={hasConflict}
                    />
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
