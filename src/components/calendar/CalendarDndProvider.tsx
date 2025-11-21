"use client"

import { DndContext, DragEndEvent, DragOverlay, PointerSensor, useSensor, useSensors } from "@dnd-kit/core"
import { useState } from "react"
import { EventCard } from "./EventCard"
import type { CalendarEvent } from "@/types/calendar"

interface CalendarDndProviderProps {
  children: React.ReactNode
  onEventDrop: (eventId: string, newStartTime: Date) => void
}

export function CalendarDndProvider({
  children,
  onEventDrop,
}: CalendarDndProviderProps) {
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement required before drag starts
      },
    })
  )

  const handleDragStart = (event: any) => {
    const { active } = event
    setActiveEvent(active.data.current.event)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.data.current.event) {
      const eventId = active.id as string
      const newStartTime = over.data.current.time as Date

      onEventDrop(eventId, newStartTime)
    }

    setActiveEvent(null)
  }

  const handleDragCancel = () => {
    setActiveEvent(null)
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {activeEvent ? (
          <div className="w-64 opacity-90">
            <EventCard event={activeEvent} isDragging />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
