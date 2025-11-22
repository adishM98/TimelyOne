"use client"

import { format } from "date-fns"
import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Plus, RefreshCw, ChevronDown, ChevronRight, Loader2, ChevronLeft } from "lucide-react"
import type { ConnectedCalendar } from "@/types/calendar"

interface CalendarSidebarProps {
  connectedCalendars: ConnectedCalendar[]
  onToggleCalendar: (calendarId: string) => void
  onAddCalendar: () => void
  onRefreshCalendars: () => void
  isCollapsed: boolean
  onToggleCollapse: () => void
  isSyncing: boolean
}

export function CalendarSidebar({
  connectedCalendars,
  onToggleCalendar,
  onAddCalendar,
  onRefreshCalendars,
  isCollapsed,
  onToggleCollapse,
  isSyncing,
}: CalendarSidebarProps) {
  // Track which accounts are collapsed/expanded
  const [collapsedAccounts, setCollapsedAccounts] = useState<Set<string>>(new Set())

  // Filter to only show calendars that are selected for syncing
  // (isVisible maps to isSelected in the database)
  const syncingCalendars = useMemo(() =>
    connectedCalendars.filter(cal => cal.isVisible),
    [connectedCalendars]
  )

  // Group calendars by connection (account)
  const accountGroups = useMemo(() => {
    const groups = new Map<string, ConnectedCalendar[]>()

    syncingCalendars.forEach(cal => {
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

  // Collapsed sidebar UI
  if (isCollapsed) {
    return (
      <div className="w-20 border-r bg-background flex flex-col h-full items-center py-4 gap-4 transition-all duration-300">
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          className="h-8 w-8"
          title="Expand sidebar"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>

        <Separator />

        <Button
          variant="ghost"
          size="icon"
          onClick={onAddCalendar}
          className="h-8 w-8"
          title="Add Calendar"
        >
          <Plus className="h-4 w-4" />
        </Button>

        {syncingCalendars.length > 0 && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onRefreshCalendars}
            className="h-8 w-8"
            title="Refresh All"
            disabled={isSyncing}
          >
            {isSyncing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        )}

        <div className="flex-1" />

        <div className="text-xs text-muted-foreground text-center font-medium">
          {syncingCalendars.length}
        </div>
      </div>
    )
  }

  // Expanded sidebar UI
  return (
    <div className="w-80 border-r bg-background flex flex-col h-full transition-all duration-300">
      {/* Sidebar header */}
      <div className="p-4 border-b">
        <div className="flex items-center gap-2 mb-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            className="h-8 w-8"
            title="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="font-semibold text-lg">Calendars</h2>
        </div>

        <div className="space-y-2">
          {syncingCalendars.length === 0 && (
            <Button
              onClick={onAddCalendar}
              className="w-full"
              size="sm"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Calendar
            </Button>
          )}

          {syncingCalendars.length > 0 && (
            <Button
              onClick={onRefreshCalendars}
              variant="outline"
              className="w-full"
              size="sm"
              disabled={isSyncing}
            >
              {isSyncing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Refreshing...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh All
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Connected calendars list */}
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {syncingCalendars.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <p>No calendars syncing</p>
              <p className="mt-2">Enable calendars in Connections page</p>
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
                      <div className="text-sm font-medium truncate" title={group.connectionEmail}>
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
                                <div className="font-medium text-sm truncate" title={calendar.name}>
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
                              <div className="text-xs text-muted-foreground flex-shrink-0">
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
          {syncingCalendars.length} calendar{syncingCalendars.length !== 1 ? 's' : ''} syncing
        </div>
      </div>
    </div>
  )
}
