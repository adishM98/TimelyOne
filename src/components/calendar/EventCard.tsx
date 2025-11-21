"use client"

import { format } from "date-fns"
import { Card } from "@/components/ui/card"
import { AlertCircle } from "lucide-react"
import type { CalendarEvent } from "@/types/calendar"
import { CALENDAR_COLORS } from "@/lib/calendar-utils"

interface EventCardProps {
  event: CalendarEvent
  style?: React.CSSProperties
  onClick?: () => void
  isDragging?: boolean
  hasConflict?: boolean
}

export function EventCard({ event, style, onClick, isDragging, hasConflict }: EventCardProps) {
  // Get color scheme based on calendar
  const colorKey = (event.calendarColor || "blue") as keyof typeof CALENDAR_COLORS
  const colors = CALENDAR_COLORS[colorKey] || CALENDAR_COLORS.blue

  return (
    <Card
      className={`
        absolute left-0 right-0 mx-1 px-2 py-1 cursor-pointer
        border-l-4 transition-all
        ${hasConflict ? "bg-red-50 border-red-500 hover:bg-red-100 ring-2 ring-red-200" : `${colors.bg} ${colors.border} ${colors.hover}`}
        ${isDragging ? "opacity-50 cursor-move" : ""}
        hover:shadow-md
      `}
      style={style}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="text-xs font-medium truncate">{event.title}</div>
        {hasConflict && (
          <AlertCircle className="h-3 w-3 text-red-600 flex-shrink-0" />
        )}
      </div>
      <div className={`text-xs ${hasConflict ? "text-red-700" : "text-muted-foreground"}`}>
        {format(event.startTime, "h:mm a")} – {format(event.endTime, "h:mm a")}
      </div>
      {event.location && (
        <div className={`text-xs truncate mt-0.5 ${hasConflict ? "text-red-600" : "text-muted-foreground"}`}>
          📍 {event.location}
        </div>
      )}
    </Card>
  )
}
