"use client"

import { format, isSameDay, isSameMonth } from "date-fns"
import { Badge } from "@/components/ui/badge"
import type { CalendarEvent } from "@/types/calendar"
import { getMonthWeeks, getEventsForDay, isAllDayEvent, CALENDAR_COLORS } from "@/lib/calendar-utils"

interface MonthViewProps {
  currentDate: Date
  events: CalendarEvent[]
  onEventClick: (event: CalendarEvent) => void
  onDayClick: (date: Date) => void
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MAX_VISIBLE_EVENTS = 3

export function MonthView({
  currentDate,
  events,
  onEventClick,
  onDayClick,
}: MonthViewProps) {
  const weeks = getMonthWeeks(currentDate)
  const today = new Date()

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* Weekday headers */}
      <div className="grid grid-cols-7 border-b bg-muted/30 sticky top-0 z-10">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="p-3 text-center border-r last:border-r-0"
          >
            <div className="text-xs font-medium text-muted-foreground uppercase">
              {day}
            </div>
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="flex-1 overflow-auto">
        <div className="grid grid-rows-5 h-full min-h-[600px]">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="grid grid-cols-7 border-b last:border-b-0">
              {week.map((day, dayIndex) => {
                const isToday = isSameDay(day, today)
                const isCurrentMonth = isSameMonth(day, currentDate)
                const dayEvents = getEventsForDay(events, day)
                const visibleEvents = dayEvents.slice(0, MAX_VISIBLE_EVENTS)
                const remainingCount = dayEvents.length - MAX_VISIBLE_EVENTS

                return (
                  <div
                    key={`${weekIndex}-${dayIndex}`}
                    className={`
                      relative border-r last:border-r-0 p-2 cursor-pointer
                      hover:bg-accent/50 transition-colors min-h-[120px]
                      overflow-hidden
                      ${isToday ? "bg-primary/5" : ""}
                      ${!isCurrentMonth ? "bg-muted/20" : ""}
                    `}
                    onClick={() => onDayClick(day)}
                  >
                    {/* Day number */}
                    <div className="flex justify-between items-start mb-1">
                      <span
                        className={`
                          text-sm font-medium
                          ${isToday
                            ? "bg-primary text-primary-foreground w-7 h-7 rounded-full flex items-center justify-center !shadow-none !outline-none !border-0 !ring-0"
                            : !isCurrentMonth
                              ? "text-muted-foreground"
                              : ""
                          }
                        `}
                      >
                        {format(day, "d")}
                      </span>
                    </div>

                    {/* Events */}
                    <div className="space-y-1">
                      {visibleEvents.map((event) => {
                        const isAllDay = isAllDayEvent(event)
                        const colorKey = (event.calendarColor || "blue") as keyof typeof CALENDAR_COLORS
                        const colors = CALENDAR_COLORS[colorKey] || CALENDAR_COLORS.blue

                        return (
                          <div
                            key={event.id}
                            onClick={(e) => {
                              e.stopPropagation()
                              onEventClick(event)
                            }}
                            className="group"
                          >
                            <Badge
                              variant="outline"
                              className={`
                                w-full justify-start text-xs truncate cursor-pointer
                                ${isAllDay ? "border-l-4 font-semibold" : "border-l-4"}
                                ${colors.bg} ${colors.hover}
                                transition-all
                              `}
                              style={{
                                borderLeftColor: event.calendarColor || "#3b82f6",
                              }}
                            >
                              <span className="truncate">
                                {isAllDay ? (
                                  event.title
                                ) : (
                                  <>
                                    {format(event.startTime, "h:mm a")} {event.title}
                                  </>
                                )}
                              </span>
                            </Badge>
                          </div>
                        )
                      })}

                      {/* Show remaining count */}
                      {remainingCount > 0 && (
                        <div className="text-xs text-muted-foreground font-medium pl-1">
                          +{remainingCount} more
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
