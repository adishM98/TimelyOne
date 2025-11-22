"use client"

import { format, isSameDay, startOfDay, addMinutes } from "date-fns"
import { useState, useMemo } from "react"
import { EventCard } from "./EventCard"
import { DraggableEventCard } from "./DraggableEventCard"
import { DroppableTimeSlot } from "./DroppableTimeSlot"
import { AllDayEventsRow } from "./AllDayEventsRow"
import type { CalendarEvent } from "@/types/calendar"
import {
  getWeekDays,
  generateTimeSlots,
  calculateEventPosition,
  getEventsForDay,
  findConflictingEvents,
  getAllDayEvents,
  getTimedEvents,
} from "@/lib/calendar-utils"

interface WeekViewProps {
  currentDate: Date
  events: CalendarEvent[]
  onEventClick: (event: CalendarEvent) => void
  onSlotClick: (date: Date) => void
  enableDragDrop?: boolean
}

const HOURS = Array.from({ length: 24 }, (_, i) => i)
const GRID_HEIGHT = 1440 // 24 hours * 60 pixels per hour

export function WeekView({
  currentDate,
  events,
  onEventClick,
  onSlotClick,
  enableDragDrop = false,
}: WeekViewProps) {
  const weekDays = getWeekDays(currentDate)
  const today = new Date()

  // Get all-day events for the entire week
  const allDayEvents = useMemo(() => {
    const weekEvents = weekDays.flatMap(day => getEventsForDay(events, day))
    return getAllDayEvents(weekEvents).filter((event, index, self) =>
      index === self.findIndex(e => e.id === event.id)
    )
  }, [events, weekDays])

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

  const handleSlotClick = (day: Date, hour: number) => {
    const slotTime = new Date(day)
    slotTime.setHours(hour, 0, 0, 0)
    onSlotClick(slotTime)
  }

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* Day headers */}
      <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b bg-muted/30 sticky top-0 z-20">
        <div className="border-r border-border/50" /> {/* Time column spacer */}
        {weekDays.map((day) => {
          const isToday = isSameDay(day, today)
          const dayOfWeek = day.getDay()
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
          return (
            <div
              key={day.toString()}
              className={`p-3 text-center border-r border-border/50 ${
                isToday ? "bg-primary/10" : isWeekend ? "bg-muted/40" : ""
              }`}
            >
              <div className="text-xs font-medium text-muted-foreground uppercase">
                {format(day, "EEE")}
              </div>
              <div
                className={`text-2xl font-semibold mt-1 ${
                  isToday ? "text-primary" : ""
                }`}
              >
                {format(day, "d")}
              </div>
            </div>
          )
        })}
      </div>

      {/* All-day events row */}
      <AllDayEventsRow
        events={allDayEvents}
        days={weekDays}
        onEventClick={onEventClick}
        view="week"
      />

      {/* Time grid */}
      <div className="flex-1 overflow-auto">
        <div className="grid grid-cols-[60px_repeat(7,1fr)] relative" style={{ height: GRID_HEIGHT }}>
          {/* Time labels column */}
          <div className="border-r border-border/50 bg-muted/20 sticky left-0 z-10">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="h-[60px] border-b border-border/50 px-2 text-right"
              >
                <span className="text-xs text-muted-foreground">
                  {hour === 0 ? "12 AM" : hour < 12 ? `${hour} AM` : hour === 12 ? "12 PM" : `${hour - 12} PM`}
                </span>
              </div>
            ))}
          </div>

          {/* Day columns with time slots */}
          {weekDays.map((day, dayIndex) => {
            const dayEvents = getEventsForDay(events, day)
            const timedEvents = getTimedEvents(dayEvents)
            const isToday = isSameDay(day, today)
            const dayOfWeek = day.getDay()
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6

            return (
              <div
                key={day.toString()}
                className={`relative border-r border-border/50 ${
                  isToday ? "bg-primary/5" : isWeekend ? "bg-muted/20" : ""
                }`}
              >
                {/* Hour slots */}
                {HOURS.map((hour) =>
                  enableDragDrop ? (
                    <DroppableTimeSlot
                      key={hour}
                      date={day}
                      hour={hour}
                      onClick={() => handleSlotClick(day, hour)}
                    />
                  ) : (
                    <div
                      key={hour}
                      className="h-[60px] border-b border-border/50 hover:bg-accent/50 cursor-pointer transition-colors"
                      onClick={() => handleSlotClick(day, hour)}
                    />
                  )
                )}

                {/* Events overlay */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="relative h-full">
                    {timedEvents.map((event) => {
                      const { top, height } = calculateEventPosition(
                        event,
                        GRID_HEIGHT
                      )
                      const hasConflict = eventConflicts.has(event.id)

                      if (enableDragDrop) {
                        return (
                          <DraggableEventCard
                            key={`${event.id}-${dayIndex}`}
                            event={event}
                            style={{ top: `${top}px`, height: `${height}px` }}
                            onClick={() => onEventClick(event)}
                          />
                        )
                      }

                      return (
                        <EventCard
                          key={`${event.id}-${dayIndex}`}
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
            )
          })}
        </div>
      </div>
    </div>
  )
}
