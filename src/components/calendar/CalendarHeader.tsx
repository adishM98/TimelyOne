"use client"

import { ChevronLeft, ChevronRight, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { CalendarView } from "@/types/calendar"

interface CalendarHeaderProps {
  formattedDateRange: string
  view: CalendarView
  onViewChange: (view: CalendarView) => void
  onPrevious: () => void
  onNext: () => void
  onToday: () => void
  onNewMeeting: () => void
}

export function CalendarHeader({
  formattedDateRange,
  view,
  onViewChange,
  onPrevious,
  onNext,
  onToday,
  onNewMeeting,
}: CalendarHeaderProps) {
  return (
    <header className="border-b bg-background">
      <div className="flex items-center justify-between px-6 py-4">
        {/* Left section - Navigation */}
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-semibold">{formattedDateRange}</h1>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              onClick={onPrevious}
              className="h-8 w-8"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={onToday}
              className="h-8 px-3"
            >
              Today
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={onNext}
              className="h-8 w-8"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Right section - View switcher and actions */}
        <div className="flex items-center gap-4">
          <Tabs value={view} onValueChange={(v) => onViewChange(v as CalendarView)}>
            <TabsList>
              <TabsTrigger value="day">Day</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="month">Month</TabsTrigger>
            </TabsList>
          </Tabs>

          <Button onClick={onNewMeeting} className="gap-2">
            <Plus className="h-4 w-4" />
            New Meeting
          </Button>
        </div>
      </div>
    </header>
  )
}
