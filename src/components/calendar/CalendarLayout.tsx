"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Navigation } from "@/components/navigation"
import { CalendarHeader } from "./CalendarHeader"
import { WeekView } from "./WeekView"
import { DayView } from "./DayView"
import { MonthView } from "./MonthView"
import { CalendarSidebar } from "./CalendarSidebar"
import { CalendarDndProvider } from "./CalendarDndProvider"
import { EventModal } from "./EventModal"
import { useCalendar } from "@/hooks/useCalendar"
import type { CalendarEvent } from "@/types/calendar"
import { differenceInMinutes } from "date-fns"

export function CalendarLayout() {
  const router = useRouter()
  const {
    currentDate,
    view,
    events,
    connectedCalendars,
    selectedEvent,
    isEventModalOpen,
    formattedDateRange,
    userId,
    goToNext,
    goToPrev,
    goToToday,
    changeView,
    addEvent,
    updateEvent,
    deleteEvent,
    openEventModal,
    closeEventModal,
    toggleCalendarVisibility,
  } = useCalendar()

  const [clickedDate, setClickedDate] = useState<Date | undefined>()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [enableDragDrop, setEnableDragDrop] = useState(true)
  const [isSyncing, setIsSyncing] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('calendar-sidebar-collapsed') === 'true'
    }
    return false
  })

  const handleNewMeeting = () => {
    setClickedDate(undefined)
    openEventModal()
  }

  const handleSlotClick = (date: Date) => {
    setClickedDate(date)
    openEventModal()
  }

  const handleEventClick = (event: CalendarEvent) => {
    setClickedDate(undefined)
    openEventModal(event)
  }

  const handleSaveEvent = (eventData: Omit<CalendarEvent, "id">) => {
    if (selectedEvent) {
      // Update existing event
      updateEvent(selectedEvent.id, eventData)
    } else {
      // Create new event
      const newEvent: CalendarEvent = {
        ...eventData,
        id: `evt-${Date.now()}`, // Generate temp ID
      }
      addEvent(newEvent)
    }
  }

  const handleDayClick = (date: Date) => {
    setClickedDate(date)
    openEventModal()
  }

  const handleAddCalendar = () => {
    router.push('/connections')
  }

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed(prev => {
      const newValue = !prev
      if (typeof window !== 'undefined') {
        localStorage.setItem('calendar-sidebar-collapsed', String(newValue))
      }
      return newValue
    })
  }

  const handleRefreshCalendars = async () => {
    if (!userId || isSyncing) return

    try {
      setIsSyncing(true)
      const res = await fetch('/api/calendar/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, forceFullSync: false })
      })

      const data = await res.json()

      if (data.success) {
        // Events will be automatically refreshed by useCalendar hook
        console.log(`Synced ${data.totalCreated} new events, ${data.totalUpdated} updated`)
      } else {
        console.error('Sync failed:', data.error)
      }
    } catch (error) {
      console.error('Sync error:', error)
    } finally {
      setIsSyncing(false)
    }
  }

  const handleEventDrop = (eventId: string, newStartTime: Date) => {
    const event = events.find(e => e.id === eventId)
    if (!event) return

    // Calculate duration
    const duration = differenceInMinutes(event.endTime, event.startTime)

    // Calculate new end time
    const newEndTime = new Date(newStartTime)
    newEndTime.setMinutes(newEndTime.getMinutes() + duration)

    // Update event with new times
    updateEvent(eventId, {
      startTime: newStartTime,
      endTime: newEndTime,
    })
  }

  return (
    <CalendarDndProvider onEventDrop={handleEventDrop}>
      <div className="flex flex-col h-screen bg-background">
        <Navigation onNewMeeting={handleNewMeeting} />
        <CalendarHeader
          formattedDateRange={formattedDateRange}
          view={view}
          onViewChange={changeView}
          onPrevious={goToPrev}
          onNext={goToNext}
          onToday={goToToday}
          onNewMeeting={handleNewMeeting}
        />

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          {isSidebarOpen && (
            <CalendarSidebar
              connectedCalendars={connectedCalendars}
              onToggleCalendar={toggleCalendarVisibility}
              onAddCalendar={handleAddCalendar}
              onRefreshCalendars={handleRefreshCalendars}
              isCollapsed={isSidebarCollapsed}
              onToggleCollapse={toggleSidebarCollapse}
              isSyncing={isSyncing}
            />
          )}

          {/* Main calendar view */}
          <main className="flex-1 overflow-hidden">
            {view === "day" && (
              <DayView
                currentDate={currentDate}
                events={events}
                onEventClick={handleEventClick}
                onSlotClick={handleSlotClick}
                enableDragDrop={enableDragDrop}
              />
            )}
            {view === "week" && (
              <WeekView
                currentDate={currentDate}
                events={events}
                onEventClick={handleEventClick}
                onSlotClick={handleSlotClick}
                enableDragDrop={enableDragDrop}
              />
            )}
          {view === "month" && (
            <MonthView
              currentDate={currentDate}
              events={events}
              onEventClick={handleEventClick}
              onDayClick={handleDayClick}
            />
          )}
        </main>
      </div>

      <EventModal
        isOpen={isEventModalOpen}
        onClose={closeEventModal}
        onSave={handleSaveEvent}
        onDelete={selectedEvent ? deleteEvent : undefined}
        event={selectedEvent}
        initialDate={clickedDate}
        connectedCalendars={connectedCalendars.map(cal => ({
          id: cal.id,
          name: cal.name,
          color: cal.color,
        }))}
      />
      </div>
    </CalendarDndProvider>
  )
}
