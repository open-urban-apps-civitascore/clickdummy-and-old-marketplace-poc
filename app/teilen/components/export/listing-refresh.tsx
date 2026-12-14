'use client'

import { useEffect, useRef } from 'react'
import { RefreshCw } from 'lucide-react'

import { useShareView } from '@teilen/components/export/share-listing-provider'
import { Button } from '@teilen/components/ui/button'
import { timeOf } from '@teilen/lib/export/dates'

const CLOCK = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })

/** A younger reading is left alone: one way back to the page fires more than one event. */
export const REREAD_AFTER_MS = 5_000
const REREAD_WAITING_MS = 20_000

/** Whether a return to the page reads GitLab again. `askedAt`: when the page last asked by itself. */
export function rereadDue({ readAt, askedAt, pending, now }: { readAt?: number; askedAt?: number; pending: boolean; now: number }): boolean {
    if (pending) return false
    return now - Math.max(readAt ?? -Infinity, askedAt ?? -Infinity) >= REREAD_AFTER_MS
}

/** Back from GitLab in another tab or window: the lists are read again, so nobody has to look for the button. */
export function useRereadOnReturn(enabled: boolean, readAt: string | undefined, pending: boolean, reload: () => void) {
    const askedAt = useRef<number | undefined>(undefined)
    useEffect(() => {
        if (!enabled) return
        const back = () => {
            if (document.visibilityState !== 'visible') return
            const now = Date.now()
            if (!rereadDue({ readAt: timeOf(readAt), askedAt: askedAt.current, pending, now })) return
            askedAt.current = now
            reload()
        }
        document.addEventListener('visibilitychange', back)
        window.addEventListener('focus', back)
        return () => {
            document.removeEventListener('visibilitychange', back)
            window.removeEventListener('focus', back)
        }
    }, [enabled, readAt, pending, reload])
}

/** While a share waits for the catalogue team, an open page keeps reading, so the arrival shows by itself. */
export function useRereadWhileWaiting(waiting: boolean, reload: () => void) {
    useEffect(() => {
        if (!waiting) return
        const timer = setInterval(() => {
            if (document.visibilityState === 'visible') reload()
        }, REREAD_WAITING_MS)
        return () => clearInterval(timer)
    }, [waiting, reload])
}

/** The time of the last reading and a quiet button; server-renderable, for the bar and its tests. */
export function ListingRefreshView({ readAt, pending, onReload }: { readAt?: string | number; pending: boolean; onReload: () => void }) {
    return (
        <div className="flex shrink-0 items-center gap-3">
            {readAt !== undefined && <span className="text-xs text-muted-foreground">Stand {CLOCK.format(new Date(readAt))}</span>}
            <Button variant="ghost" icon={RefreshCw} pending={pending} onClick={onReload}>
                Aktualisieren
            </Button>
        </div>
    )
}

/**
 * „Stand 14:32“ and „Aktualisieren“ at the end of the tab bar: one place to
 * ask GitLab again, instead of a button per row. Quiet, because the lists
 * read themselves again on a return to the page. Nothing for a person who
 * may not see what was submitted.
 */
export function ListingRefresh({ enabled }: { enabled: boolean }) {
    const view = useShareView(enabled)
    useRereadOnReturn(enabled, view.readAt ?? undefined, view.pending, view.reload)
    if (!enabled) return null
    return <ListingRefreshView readAt={view.readAt ?? undefined} pending={view.pending} onReload={view.reload} />
}
