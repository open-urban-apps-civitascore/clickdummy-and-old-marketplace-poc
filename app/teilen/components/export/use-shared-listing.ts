'use client'

import { useCallback, useEffect, useState } from 'react'

import type { ShareListing, SharedPackageRow } from '@teilen/lib/export/share-listing'
import { HERE } from '@teilen/lib/played/datasets'
import { readWorld } from '@teilen/lib/played/store'
import { rowsOf } from '@teilen/lib/played/world'

// PLAYED: reads the played world instead of `GET /api/shares`. As there, the list changes only with a reading:
// what the Katalog-Team does on the played GitLab page shows after „Aktualisieren“.

type Shown = Omit<ShareListing, 'rows'> & { rows: SharedPackageRow[] | null }

/** The last reading in this tab: a visit back to „Teilen“ shows it at once while it is read again. */
let kept: ShareListing | undefined

export function useSharedListing(enabled: boolean) {
    const [shown, setShown] = useState<Shown>(() => kept ?? { rows: null })
    const [attempt, setAttempt] = useState(0)
    const [loaded, setLoaded] = useState(0)
    const [answered, setAnswered] = useState(-1)

    useEffect(() => {
        if (!enabled) return
        const asked = attempt
        const timer = window.setTimeout(() => {
            const read: ShareListing = { rows: rowsOf(readWorld()), instance: HERE, readAt: new Date().toISOString() }
            kept = read
            setShown(read)
            setLoaded((count) => count + 1)
            setAnswered(asked)
        }, 600)
        return () => window.clearTimeout(timer)
    }, [enabled, attempt])

    const reload = useCallback(() => setAttempt((n) => n + 1), [])
    return { ...shown, loaded, pending: enabled && answered !== attempt, reload }
}
