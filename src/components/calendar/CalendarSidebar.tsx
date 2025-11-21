"use client"

import { format } from "date-fns"
import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Plus, RefreshCw, Settings, ChevronDown, ChevronRight } from "lucide-react"
import type { ConnectedCalendar } from "@/types/calendar"

interface CalendarSidebarProps {
  connectedCalendars: ConnectedCalendar[]
  onToggleCalendar: (calendarId: string) => void
  onAddCalendar: () => void
  onRefreshCalendars: () => void
  onSettings: () => void
}

export function CalendarSidebar({
  connectedCalendars,
  onToggleCalendar,
  onAddCalendar,
  onRefreshCalendars,
  onSettings,
}: CalendarSidebarProps) {
  // Track which accounts are collapsed/expanded
  const [collapsedAccounts, setCollapsedAccounts] = useState<Set<string>>(new Set())

  // Group calendars by connection (account)
  const accountGroups = useMemo(() => {
    const groups = new Map<string, ConnectedCalendar[]>()

    connectedCalendars.forEach(cal => {
      const key = cal.connectionId
      if (!groups.has(key)) {
        groups.set(key, [])
      }
      groups.get(key)!.push(cal)
    })

    return Array.from(groups.entries()).map(([connectionId, calendars]) => ({
      connectionId,
      connectionEmail: calendars[0]?.connectionEmail || '',
      provider: calendars[0]?.provider || 'google',
      calendars
    }))
  }, [connectedCalendars])

  const toggleAccountCollapse = (connectionId: string) => {
    setCollapsedAccounts(prev => {
      const next = new Set(prev)
      if (next.has(connectionId)) {
        next.delete(connectionId)
      } else {
        next.add(connectionId)
      }
      return next
    })
  }

  const toggleAllCalendarsInAccount = (connectionId: string, shouldBeVisible: boolean) => {
    const accountCalendars = accountGroups.find(g => g.connectionId === connectionId)?.calendars || []
    accountCalendars.forEach(cal => {
      if (cal.isVisible !== shouldBeVisible) {
        onToggleCalendar(cal.id)
      }
    })
  }

  const getStatusBadge = (calendar: ConnectedCalendar) => {
    switch (calendar.status) {
      case "synced":
        return (
          <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
            Synced
          </Badge>
        )
      case "syncing":
        return (
          <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
            Syncing...
          </Badge>
        )
      case "error":
        return (
          <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
            Error
          </Badge>
        )
    }
  }

  const getProviderIcon = (provider: "google" | "microsoft") => {
    if (provider === "google") {
      return (
        <div className="w-5 h-5 rounded-full bg-white border flex items-center justify-center text-xs font-bold">
          G
        </div>
      )
    }
    return (
      <div className="w-5 h-5 rounded-full bg-white border flex items-center justify-center text-xs font-bold">
        M
      </div>
    )
  }

  return (
    <div className="w-64 border-r bg-background flex flex-col h-full">
      {/* Sidebar header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-lg">Calendars</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onSettings}
            className="h-8 w-8"
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-2">
          {connectedCalendars.length === 0 && (
            <Button
              onClick={onAddCalendar}
              className="w-full"
              size="sm"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Calendar
            </Button>
          )}

          {connectedCalendars.length > 0 && (
            <Button
              onClick={onRefreshCalendars}
              variant="outline"
              className="w-full"
              size="sm"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh All
            </Button>
          )}
        </div>
      </div>

      {/* Connected calendars list */}
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {connectedCalendars.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <p>No calendars connected</p>
              <p className="mt-2">Click "Add Calendar" to get started</p>
            </div>
          ) : (
            accountGroups.map((group) => {
              const isCollapsed = collapsedAccounts.has(group.connectionId)
              const allVisible = group.calendars.every(cal => cal.isVisible)
              const someVisible = group.calendars.some(cal => cal.isVisible)

              return (
                <div key={group.connectionId} className="space-y-2">
                  {/* Account header */}
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 p-0"
                      onClick={() => toggleAccountCollapse(group.connectionId)}
                    >
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>

                    {getProviderIcon(group.provider)}

                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {group.connectionEmail}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {group.calendars.length} calendar{group.calendars.length !== 1 ? 's' : ''}
                      </div>
                    </div>

                    <Switch
                      checked={allVisible}
                      onCheckedChange={(checked) => toggleAllCalendarsInAccount(group.connectionId, checked)}
                      className="ml-2"
                    />
                  </div>

                  {/* Calendars in this account */}
                  {!isCollapsed && (
                    <div className="ml-4 space-y-2">
                      {group.calendars.map((calendar) => (
                        <div
                          key={calendar.id}
                          className="p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                        >
                          {/* Calendar header */}
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <div
                                className="w-4 h-4 rounded-full border-2 flex-shrink-0"
                                style={{ backgroundColor: calendar.color }}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-sm truncate">
                                  {calendar.name}
                                </div>
                                {calendar.eventCount !== undefined && (
                                  <div className="text-xs text-muted-foreground">
                                    {calendar.eventCount} event{calendar.eventCount !== 1 ? 's' : ''}
                                  </div>
                                )}
                              </div>
                            </div>
                            <Switch
                              checked={calendar.isVisible}
                              onCheckedChange={() => onToggleCalendar(calendar.id)}
                              className="ml-2"
                            />
                          </div>

                          {/* Calendar status */}
                          <div className="flex items-center justify-between">
                            {getStatusBadge(calendar)}
                            {calendar.lastSyncAt && (
                              <div className="text-xs text-muted-foreground">
                                {format(calendar.lastSyncAt, "h:mm a")}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </ScrollArea>

      {/* Sidebar footer */}
      <div className="p-4 border-t">
        <div className="text-xs text-muted-foreground text-center">
          {connectedCalendars.filter(c => c.isVisible).length} of{" "}
          {connectedCalendars.length} calendars visible
        </div>
      </div>
    </div>
  )
}
