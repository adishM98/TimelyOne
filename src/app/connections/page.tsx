'use client'

import { useEffect, useState } from "react"
import { Navigation } from "@/components/navigation"
import { ConnectionHeader } from "@/components/connections/connection-header"
import { AccountAccordion } from "@/components/connections/account-accordion"
import { CalendarList } from "@/components/connections/calendar-list"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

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

export default function ConnectionsPage() {
  const [connections, setConnections] = useState<Connection[]>([])
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [disconnecting, setDisconnecting] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null)

  // Confirmation dialog states
  const [disconnectDialogOpen, setDisconnectDialogOpen] = useState(false)
  const [pendingDisconnectId, setPendingDisconnectId] = useState<string | null>(null)
  const [forceSyncDialogOpen, setForceSyncDialogOpen] = useState(false)

  // Booking links warning dialog
  const [bookingLinksDialogOpen, setBookingLinksDialogOpen] = useState(false)
  const [affectedBookingLinks, setAffectedBookingLinks] = useState<Array<{
    title: string
    slug: string
    isActive: boolean
    url: string
  }>>([])
  const [bookingLinksMessage, setBookingLinksMessage] = useState('')

  useEffect(() => {
    fetchConnections()
  }, [])

  async function fetchConnections(): Promise<Connection[]> {
    try {
      setLoading(true)

      // Get user first
      const userRes = await fetch('/api/setup')
      const userData = await userRes.json()
      console.log('Setup API response:', userData)

      if (userData.user) {
        console.log('Setting userId to:', userData.user.id)
        setUserId(userData.user.id)

        // Fetch connections
        const res = await fetch(`/api/calendar/connections?userId=${userData.user.id}`)
        const data = await res.json()
        console.log('Connections API response:', data)

        if (data.connections) {
          console.log('Setting connections:', data.connections)
          setConnections(data.connections)
          return data.connections
        } else {
          console.log('No connections found in response')
          return []
        }
      } else {
        console.log('No user found in setup response')
        return []
      }
    } catch (error) {
      console.error('Failed to fetch connections:', error)
      return []
    } finally {
      setLoading(false)
    }
  }

  async function handleConnect(provider: 'google' | 'microsoft') {
    console.log('handleConnect called, userId:', userId)
    if (!userId) {
      toast.error('Please wait for the page to finish loading')
      return
    }

    try {
      setConnecting(true)
      const res = await fetch('/api/calendar/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider })
      })

      const data = await res.json()

      if (data.redirectUrl) {
        // Open OAuth in new tab
        window.open(data.redirectUrl, '_blank', 'width=600,height=700')
        toast.info('Complete the authentication in the new tab, then click "Refresh Connections" to see your connected account')
      } else if (data.error) {
        toast.error(data.error)
      }
    } catch (error) {
      console.error('Connection error:', error)
      toast.error('Failed to initiate connection')
    } finally {
      setConnecting(false)
    }
  }

  async function handleRefreshConnections() {
    if (!userId) return

    try {
      setRefreshing(true)

      // Store current connections count to detect new connections
      const previousConnectionsCount = connections.length

      const res = await fetch('/api/calendar/callback', {
        method: 'GET'
      })

      if (res.ok) {
        // Refresh the connections list and get the new connections
        const newConnections = await fetchConnections()

        // Check if new connections were added
        const hasNewConnections = newConnections.length > previousConnectionsCount

        if (hasNewConnections) {
          // Auto-trigger sync for new connections
          toast.success('New connection detected! Syncing calendars...')
          await performSync(false)
        } else {
          toast.success('Connections refreshed successfully!')
        }
      } else {
        toast.error('Failed to refresh connections')
      }
    } catch (error) {
      console.error('Refresh error:', error)
      toast.error('Failed to refresh connections')
    } finally {
      setRefreshing(false)
    }
  }

  function handleDisconnect(connectionId: string) {
    if (!userId) return
    setPendingDisconnectId(connectionId)
    setDisconnectDialogOpen(true)
  }

  async function confirmDisconnect(force: boolean = false) {
    if (!pendingDisconnectId) return

    try {
      setDisconnecting(pendingDisconnectId)
      const res = await fetch('/api/calendar/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          connectionId: pendingDisconnectId,
          force
        })
      })

      const data = await res.json()

      if (data.success) {
        toast.success('Account disconnected successfully')
        fetchConnections()
        setDisconnectDialogOpen(false)
        setBookingLinksDialogOpen(false)
        setPendingDisconnectId(null)
      } else if (data.requiresConfirmation && !force) {
        // Show booking links warning
        setAffectedBookingLinks(data.affectedBookingLinks || [])
        setBookingLinksMessage(data.message || '')
        setDisconnectDialogOpen(false)
        setBookingLinksDialogOpen(true)
      } else {
        toast.error(data.error || 'Failed to disconnect account')
      }
    } catch (error) {
      console.error('Disconnect error:', error)
      toast.error('Failed to disconnect account')
    } finally {
      setDisconnecting(null)
    }
  }

  function handleForceDisconnect() {
    confirmDisconnect(true)
  }

  function cancelDisconnect() {
    setDisconnectDialogOpen(false)
    setBookingLinksDialogOpen(false)
    setPendingDisconnectId(null)
    setDisconnecting(null)
  }

  function handleSync(connectionId?: string, forceFullSync: boolean = false) {
    if (!userId) return

    if (forceFullSync) {
      setForceSyncDialogOpen(true)
      return
    }

    performSync(false)
  }

  async function performSync(forceFullSync: boolean) {
    try {
      setSyncing(true)
      const res = await fetch('/api/calendar/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, forceFullSync })
      })

      const data = await res.json()

      if (data.success) {
        toast.success(`Synced ${data.totalCreated} new events, ${data.totalUpdated} updated${forceFullSync ? ' (Full sync completed)' : ''}`)
        fetchConnections()
      } else {
        toast.error(data.error || 'Sync failed')
      }
    } catch (error) {
      console.error('Sync error:', error)
      toast.error('Failed to sync calendars')
    } finally {
      setSyncing(false)
      setForceSyncDialogOpen(false)
    }
  }

  async function handleToggleCalendar(calendarId: string, currentlySelected: boolean) {
    try {
      const res = await fetch(`/api/calendar/calendars/${calendarId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSelected: !currentlySelected })
      })

      const data = await res.json()

      if (data.success) {
        // Refresh connections to show updated state
        fetchConnections()
      } else {
        toast.error(data.error || 'Failed to update calendar')
      }
    } catch (error) {
      console.error('Toggle calendar error:', error)
      toast.error('Failed to update calendar selection')
    }
  }

  const selectedConnection = selectedAccountId
    ? connections.find(c => c.id === selectedAccountId) || null
    : null

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container py-6 px-4 max-w-7xl">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <ConnectionHeader
              connectionsCount={connections.length}
              onRefreshConnections={handleRefreshConnections}
              onSyncAll={() => handleSync(undefined, false)}
              onForceFullSync={() => handleSync(undefined, true)}
              isRefreshing={refreshing}
              isSyncing={syncing}
            />

            {/* Two-column layout */}
            <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
              {/* Left column: Account accordion */}
              <AccountAccordion
                connections={connections}
                selectedAccountId={selectedAccountId}
                onAccountSelect={setSelectedAccountId}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                connecting={connecting}
                disconnecting={disconnecting}
              />

              {/* Right column: Calendar list */}
              <CalendarList
                selectedConnection={selectedConnection}
                onToggleCalendar={handleToggleCalendar}
              />
            </div>
          </>
        )}
      </main>

      {/* Disconnect Confirmation Dialog */}
      <AlertDialog open={disconnectDialogOpen} onOpenChange={setDisconnectDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect Account</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to disconnect this account? All synced events will be deleted from your local database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelDisconnect}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirmDisconnect(false)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Booking Links Warning Dialog */}
      <AlertDialog open={bookingLinksDialogOpen} onOpenChange={setBookingLinksDialogOpen}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Booking Links Detected</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                <p>{bookingLinksMessage}</p>

                {affectedBookingLinks.length > 0 && (
                  <div className="border rounded-md p-3 bg-muted/50">
                    <p className="text-sm font-medium mb-2">Affected booking links:</p>
                    <ul className="space-y-2">
                      {affectedBookingLinks.map((link) => (
                        <li key={link.slug} className="text-sm">
                          <div className="font-medium">{link.title}</div>
                          <div className="text-muted-foreground">
                            {link.url}
                            {link.isActive ? (
                              <span className="ml-2 text-green-600">(Active)</span>
                            ) : (
                              <span className="ml-2 text-gray-500">(Inactive)</span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="text-sm font-medium text-destructive">
                  This action cannot be undone. Do you want to proceed?
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelDisconnect}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleForceDisconnect}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Yes, Disconnect and Delete Booking Links
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Force Sync Confirmation Dialog */}
      <AlertDialog open={forceSyncDialogOpen} onOpenChange={setForceSyncDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Force Full Sync</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete all local events and re-download everything from your calendars. This process cannot be undone. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => performSync(true)}>
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
