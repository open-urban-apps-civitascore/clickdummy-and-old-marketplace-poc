'use client'

import { RefreshCw } from 'lucide-react'

import { useShareView } from '@teilen/components/export/share-listing-provider'
import { Button } from '@teilen/components/ui/button'

const CLOCK = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })

/** The time of the last reading and the button; server-renderable, for the bar and its tests. */
export function ListingRefreshView({ readAt, pending, onReload }: { readAt?: string | number; pending: boolean; onReload: () => void }) {
    return (
        <div className="flex shrink-0 items-center gap-3">
            {readAt !== undefined && <span className="text-xs text-muted-foreground">Stand von {CLOCK.format(new Date(readAt))}</span>}
            <Button icon={RefreshCw} pending={pending} onClick={onReload}>
                Aktualisieren
            </Button>
        </div>
    )
}

/**
 * „Aktualisieren“ and „Stand von 14:32“ at the end of the tab bar: one place
 * to ask GitLab again, instead of a button per row. Nothing for a person who
 * may not see what was submitted.
 */
export function ListingRefresh({ enabled }: { enabled: boolean }) {
    const view = useShareView(enabled)
    if (!enabled) return null
    return <ListingRefreshView readAt={view.readAt ?? undefined} pending={view.pending} onReload={view.reload} />
}
