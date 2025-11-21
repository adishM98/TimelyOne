"use client"

import { useDroppable } from "@dnd-kit/core"
import { cn } from "@/lib/utils"

interface DroppableTimeSlotProps {
  date: Date
  hour: number
  children?: React.ReactNode
  onClick?: () => void
  className?: string
}

export function DroppableTimeSlot({
  date,
  hour,
  children,
  onClick,
  className,
}: DroppableTimeSlotProps) {
  const slotId = `slot-${date.toISOString()}-${hour}`
  const slotTime = new Date(date)
  slotTime.setHours(hour, 0, 0, 0)

  const { isOver, setNodeRef } = useDroppable({
    id: slotId,
    data: {
      time: slotTime,
      hour,
      date,
    },
  })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "h-[60px] border-b hover:bg-accent/50 cursor-pointer transition-colors",
        isOver && "bg-primary/20 border-primary",
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  )
}
