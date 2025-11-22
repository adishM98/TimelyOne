"use client"

import { format } from "date-fns"
import { Card } from "@/components/ui/card"
import { AlertCircle, Video } from "lucide-react"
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
        absolute left-0 right-0 mx-1 px-2.5 py-1.5 cursor-pointer
        rounded-xl border-l-4 transition-all duration-200
        ${hasConflict
          ? "bg-red-50 border-red-500 hover:bg-red-100 ring-2 ring-red-200 shadow-sm hover:shadow-md"
          : `${colors.bg} ${colors.border} ${colors.hover} shadow-sm hover:shadow-lg`
        }
        ${isDragging ? "opacity-50 cursor-move" : "hover:-translate-y-0.5"}
      `}
      style={style}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="flex items-center gap-1 flex-1 min-w-0">
          <span className="text-sm font-semibold truncate leading-tight">{event.title}</span>
          {event.meetLink && (
            <Video className="h-3 w-3 text-blue-500 flex-shrink-0" title="Has Google Meet link" />
          )}
        </div>
        {hasConflict && (
          <AlertCircle className="h-3 w-3 text-red-600 flex-shrink-0 mt-0.5" />
        )}
      </div>
      <div className={`text-xs mt-0.5 ${hasConflict ? "text-red-700" : "text-muted-foreground"}`}>
        {format(event.startTime, "h:mm a")} – {format(event.endTime, "h:mm a")}
      </div>
      {event.location && (
        <div className={`text-xs truncate mt-1 ${hasConflict ? "text-red-600" : "text-muted-foreground"}`}>
          📍 {event.location}
        </div>
      )}
    </Card>
  )
}
