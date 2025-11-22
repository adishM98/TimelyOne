'use client'

import { useEffect, useState } from "react"
import { Navigation } from "@/components/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { CalendarIcon, Loader2, CheckCircle2, XCircle, RefreshCw, Trash2 } from "lucide-react"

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

  useEffect(() => {
    fetchConnections()
  }, [])

  async function fetchConnections() {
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
        } else {
          console.log('No connections found in response')
        }
      } else {
        console.log('No user found in setup response')
      }
    } catch (error) {
      console.error('Failed to fetch connections:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleConnect(provider: 'google' | 'microsoft') {
    console.log('handleConnect called, userId:', userId)
    if (!userId) {
      alert('Please wait for the page to finish loading')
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
        alert('Complete the authentication in the new tab, then click "Refresh Connections" to see your connected account')
      } else if (data.error) {
        alert(data.error)
      }
    } catch (error) {
      console.error('Connection error:', error)
      alert('Failed to initiate connection')
    } finally {
      setConnecting(false)
    }
  }

  async function handleRefreshConnections() {
    if (!userId) return

    try {
      setRefreshing(true)
      const res = await fetch('/api/calendar/callback', {
        method: 'GET'
      })

      if (res.ok) {
        // Refresh the connections list
        await fetchConnections()
        alert('Connections refreshed successfully!')
      } else {
        alert('Failed to refresh connections')
      }
    } catch (error) {
      console.error('Refresh error:', error)
      alert('Failed to refresh connections')
    } finally {
      setRefreshing(false)
    }
  }

  async function handleDisconnect(connectionId: string) {
    if (!userId) return

    if (!confirm('Are you sure you want to disconnect this account? All synced events will be deleted.')) {
      return
    }

    try {
      setDisconnecting(connectionId)
      const res = await fetch('/api/calendar/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectionId })
      })

      const data = await res.json()

      if (data.success) {
        alert('Account disconnected successfully')
        fetchConnections()
      } else {
        alert(data.error || 'Failed to disconnect account')
      }
    } catch (error) {
      console.error('Disconnect error:', error)
      alert('Failed to disconnect account')
    } finally {
      setDisconnecting(null)
    }
  }

  async function handleSync(connectionId?: string, forceFullSync: boolean = false) {
    if (!userId) return

    if (forceFullSync && !confirm('Force full sync will delete all local events and re-download everything from Google Calendar. Continue?')) {
      return
    }

    try {
      setSyncing(true)
      const res = await fetch('/api/calendar/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, forceFullSync })
      })

      const data = await res.json()

      if (data.success) {
        alert(`Synced ${data.totalCreated} new events, ${data.totalUpdated} updated${forceFullSync ? ' (Full sync completed)' : ''}`)
        fetchConnections()
      } else {
        alert(data.error || 'Sync failed')
      }
    } catch (error) {
      console.error('Sync error:', error)
      alert('Failed to sync calendars')
    } finally {
      setSyncing(false)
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
        alert(data.error || 'Failed to update calendar')
      }
    } catch (error) {
      console.error('Toggle calendar error:', error)
      alert('Failed to update calendar selection')
    }
  }

  const googleConnections = connections.filter(c => c.provider === 'google')
  const microsoftConnections = connections.filter(c => c.provider === 'microsoft')

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container py-6 px-4 max-w-4xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Calendar Connections</h1>
          <p className="text-muted-foreground mt-2">
            Connect multiple calendar accounts from Google and Outlook
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Add Account Buttons */}
            <div className="grid gap-4 md:grid-cols-2 mb-6">
              <Button
                className="h-20 text-base"
                variant="outline"
                onClick={() => handleConnect('google')}
                disabled={connecting}
              >
                {connecting ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <CalendarIcon className="h-5 w-5 mr-2" />
                    Add Google Calendar
                  </>
                )}
              </Button>

              <Button
                className="h-20 text-base"
                variant="outline"
                onClick={() => handleConnect('microsoft')}
                disabled={connecting}
              >
                {connecting ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <CalendarIcon className="h-5 w-5 mr-2" />
                    Add Outlook
                  </>
                )}
              </Button>
            </div>

            {/* Refresh Connections Button */}
            <div className="mb-6">
              <Button
                className="w-full"
                variant="secondary"
                onClick={handleRefreshConnections}
                disabled={refreshing}
              >
                {refreshing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Refreshing connections...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh Connections
                  </>
                )}
              </Button>
            </div>

            {/* Connected Accounts */}
            {connections.length > 0 && (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Connected Accounts</CardTitle>
                    <CardDescription>
                      {connections.length} account{connections.length !== 1 ? 's' : ''} connected
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSync(undefined, false)}
                      disabled={syncing}
                    >
                      {syncing ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Syncing...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Sync All
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSync(undefined, true)}
                      disabled={syncing}
                    >
                      Force Full Sync
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {connections.map((conn) => (
                      <div key={conn.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                              {conn.provider === 'google' ? (
                                <span className="text-lg font-bold">G</span>
                              ) : (
                                <span className="text-lg font-bold">M</span>
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-medium">{conn.email}</p>
                                <Badge variant={conn.status === 'ACTIVE' ? 'default' : 'secondary'}>
                                  {conn.status}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground capitalize">
                                {conn.provider} Calendar
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDisconnect(conn.id)}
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

                        {conn.lastSyncAt && (
                          <p className="text-xs text-muted-foreground mb-3">
                            Last synced: {new Date(conn.lastSyncAt).toLocaleString()}
                          </p>
                        )}

                        {conn.calendars && conn.calendars.length > 0 && (
                          <div className="mt-3 space-y-2 border-t pt-3">
                            <p className="text-sm font-medium text-muted-foreground">
                              Calendars ({conn.calendars.length})
                            </p>
                            <div className="space-y-2">
                              {conn.calendars.map((cal) => (
                                <div key={cal.id} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                                  <div className="flex items-center gap-2">
                                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                      <p className="text-sm font-medium">{cal.name}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {cal.eventCount} event{cal.eventCount !== 1 ? 's' : ''}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Switch
                                      checked={cal.isSelected}
                                      onCheckedChange={() => handleToggleCalendar(cal.id, cal.isSelected)}
                                    />
                                    <span className="text-xs text-muted-foreground">
                                      {cal.isSelected ? 'Syncing' : 'Paused'}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {connections.length === 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Get Started</CardTitle>
                  <CardDescription>
                    Connect your first calendar account to start syncing events
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8 text-muted-foreground">
                    <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No accounts connected yet</p>
                    <p className="text-sm mt-2">Click one of the buttons above to get started</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </main>
    </div>
  )
}
