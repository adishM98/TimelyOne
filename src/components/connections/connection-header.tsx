"use client"

import { Button } from "@/components/ui/button"
import { Loader2, RefreshCw } from "lucide-react"

interface ConnectionHeaderProps {
  connectionsCount: number
  onRefreshConnections: () => void
  onSyncAll: () => void
  onForceFullSync: () => void
  isRefreshing: boolean
  isSyncing: boolean
}

export function ConnectionHeader({
  connectionsCount,
  onRefreshConnections,
  onSyncAll,
  onForceFullSync,
  isRefreshing,
  isSyncing,
}: ConnectionHeaderProps) {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-3xl font-bold">Calendar Connections</h1>
          <p className="text-muted-foreground mt-2">
            Connect multiple calendar accounts from Google and Outlook
          </p>
        </div>

        <div className="flex gap-2">
          {/* Always show refresh button - needed after first OAuth */}
          <Button
            variant="outline"
            size="sm"
            onClick={onRefreshConnections}
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Refreshing...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh Connections
              </>
            )}
          </Button>

          {/* Only show sync buttons when connections exist */}
          {connectionsCount > 0 && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={onSyncAll}
                disabled={isSyncing}
              >
                {isSyncing ? (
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
                onClick={onForceFullSync}
                disabled={isSyncing}
              >
                Force Full Sync
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
