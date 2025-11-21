"use client"

import { useDraggable } from "@dnd-kit/core"
import { CSS } from "@dnd-kit/utilities"
import { EventCard } from "./EventCard"
import type { CalendarEvent } from "@/types/calendar"

interface DraggableEventCardProps {
  event: CalendarEvent
  style?: React.CSSProperties
  onClick?: (e: React.MouseEvent) => void
}

export function DraggableEventCard({
  event,
  style,
  onClick,
}: DraggableEventCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: event.id,
    data: {
      event,
    },
  })

  const draggableStyle: React.CSSProperties = {
    ...style,
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
    cursor: isDragging ? "grabbing" : "grab",
  }

  const handleClick = (e: React.MouseEvent) => {
    // Only trigger click if not dragging
    if (!isDragging && onClick) {
      onClick(e)
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={draggableStyle}
      {...listeners}
      {...attributes}
      className="absolute left-0 right-0 mx-1"
    >
      <EventCard
        event={event}
        onClick={handleClick}
        isDragging={isDragging}
      />
    </div>
  )
}
