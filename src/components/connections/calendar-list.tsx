"use client"

import { CalendarIcon } from "lucide-react"
import { Switch } from "@/components/ui/switch"

interface Calendar {
  id: string
  name: string
  isSelected: boolean
  eventCount: number
}

interface Connection {
  id: string
  provider: string
  email: string
  calendars: Calendar[]
}

interface CalendarListProps {
  selectedConnection: Connection | null
  onToggleCalendar: (calendarId: string, currentlySelected: boolean) => void
}

export function CalendarList({
  selectedConnection,
  onToggleCalendar,
}: CalendarListProps) {
  if (!selectedConnection) {
    return (
      <div className="border rounded-lg p-12 text-center text-muted-foreground">
        <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p className="text-sm font-medium mb-2">Select an account</p>
        <p className="text-xs">
          Click on an account from the left to view its calendars
        </p>
      </div>
    )
  }

  if (selectedConnection.calendars.length === 0) {
    return (
      <div className="border rounded-lg p-12 text-center text-muted-foreground">
        <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p className="text-sm font-medium mb-2">No calendars found</p>
        <p className="text-xs">
          This account doesn't have any calendars yet
        </p>
      </div>
    )
  }

  return (
    <div className="border rounded-lg">
      <div className="p-3 border-b bg-muted/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-background border flex items-center justify-center">
              {selectedConnection.provider === 'google' ? (
                <span className="text-xs font-bold">G</span>
              ) : (
                <span className="text-xs font-bold">M</span>
              )}
            </div>
            <div>
              <p className="text-sm font-medium">{selectedConnection.email}</p>
              <p className="text-xs text-muted-foreground capitalize">
                {selectedConnection.calendars.length} calendar{selectedConnection.calendars.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="divide-y">
        {selectedConnection.calendars.map((calendar) => (
          <div
            key={calendar.id}
            className="p-3 flex items-center justify-between hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div
                className="w-4 h-4 rounded-full border-2 flex-shrink-0"
                style={{
                  backgroundColor: '#4285F4', // Default color - could be made dynamic
                }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" title={calendar.name}>
                  {calendar.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {calendar.eventCount} event{calendar.eventCount !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-xs text-muted-foreground">
                {calendar.isSelected ? 'Syncing' : 'Paused'}
              </span>
              <Switch
                checked={calendar.isSelected}
                onCheckedChange={() => onToggleCalendar(calendar.id, calendar.isSelected)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
