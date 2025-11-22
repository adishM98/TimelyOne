"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CalendarIcon, Loader2, Trash2 } from "lucide-react"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

interface Connection {
  id: string
  provider: string
  email: string
  status: string
  connectedAt: string
  lastSyncAt: string | null
  calendars: Array<{
    id: string
    name: string
    isSelected: boolean
    eventCount: number
  }>
}

interface AccountAccordionProps {
  connections: Connection[]
  selectedAccountId: string | null
  onAccountSelect: (accountId: string | null) => void
  onConnect: (provider: 'google' | 'microsoft') => void
  onDisconnect: (connectionId: string) => void
  connecting: boolean
  disconnecting: string | null
}

export function AccountAccordion({
  connections,
  selectedAccountId,
  onAccountSelect,
  onConnect,
  onDisconnect,
  connecting,
  disconnecting,
}: AccountAccordionProps) {
  return (
    <div className="space-y-4">
      {/* Add Account Buttons */}
      <div className="space-y-2">
        <Button
          className="w-full justify-start"
          variant="outline"
          size="sm"
          onClick={() => onConnect('google')}
          disabled={connecting}
        >
          {connecting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Connecting...
            </>
          ) : (
            <>
              <CalendarIcon className="h-4 w-4 mr-2" />
              Add Google Calendar
            </>
          )}
        </Button>

        <Button
          className="w-full justify-start"
          variant="outline"
          size="sm"
          onClick={() => onConnect('microsoft')}
          disabled={connecting}
        >
          {connecting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Connecting...
            </>
          ) : (
            <>
              <CalendarIcon className="h-4 w-4 mr-2" />
              Add Outlook
            </>
          )}
        </Button>
      </div>

      {/* Connected Accounts */}
      {connections.length > 0 && (
        <div className="border rounded-lg">
          <div className="p-3 border-b bg-muted/50">
            <p className="text-sm font-medium">
              Connected Accounts ({connections.length})
            </p>
          </div>

          <Accordion
            type="single"
            collapsible
            value={selectedAccountId || undefined}
            onValueChange={(value) => onAccountSelect(value || null)}
          >
            {connections.map((conn) => (
              <AccordionItem key={conn.id} value={conn.id} className="border-b last:border-0">
                <AccordionTrigger className="px-3 py-3 hover:no-underline hover:bg-muted/50">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-8 h-8 rounded-full bg-background border flex items-center justify-center flex-shrink-0">
                      {conn.provider === 'google' ? (
                        <span className="text-sm font-bold">G</span>
                      ) : (
                        <span className="text-sm font-bold">M</span>
                      )}
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{conn.email}</p>
                        <Badge
                          variant={conn.status === 'ACTIVE' ? 'default' : 'secondary'}
                          className="text-xs flex-shrink-0"
                        >
                          {conn.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground capitalize">
                        {conn.provider} Calendar
                      </p>
                    </div>
                  </div>
                </AccordionTrigger>

                <AccordionContent className="px-3 pb-3">
                  <div className="space-y-3 pt-2">
                    {conn.lastSyncAt && (
                      <p className="text-xs text-muted-foreground">
                        Last synced: {new Date(conn.lastSyncAt).toLocaleString()}
                      </p>
                    )}

                    <div className="text-xs text-muted-foreground">
                      {conn.calendars.length} calendar{conn.calendars.length !== 1 ? 's' : ''} •{' '}
                      {conn.calendars.filter(c => c.isSelected).length} syncing
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={(e) => {
                        e.stopPropagation()
                        onDisconnect(conn.id)
                      }}
                      disabled={disconnecting === conn.id}
                    >
                      {disconnecting === conn.id ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Disconnecting...
                        </>
                      ) : (
                        <>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Disconnect
                        </>
                      )}
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      )}

      {connections.length === 0 && (
        <div className="border rounded-lg p-6 text-center text-muted-foreground">
          <CalendarIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No accounts connected yet</p>
          <p className="text-xs mt-1">Click one of the buttons above to get started</p>
        </div>
      )}
    </div>
  )
}
