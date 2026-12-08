'use client'

import Link from 'next/link'
import { RotateCcw } from 'lucide-react'

import { Button } from '@teilen/components/ui/button'
import { resetWorld } from '@teilen/lib/played/store'
import { PERSON } from '@teilen/lib/played/world'

const DRAFTS = 'marketplace.share-draft.v1:'

/** The clickdummy's own line: what is played, and the way back to the example shares. */
export function PlayedNote() {
    const reset = () => {
        for (const key of Object.keys(window.localStorage)) if (key.startsWith(DRAFTS)) window.localStorage.removeItem(key)
        resetWorld()
        window.location.reload()
    }
    return (
        <aside className="flex flex-col gap-2 rounded-xl border border-dashed px-5 py-4 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>
                Klickdummy: Teilen läuft hier ohne GitLab, angemeldet als {PERSON}. „In GitLab ansehen“ führt auf eine nachgestellte
                Seite - dort nimmst du als Katalog-Team an oder lehnst ab. Zurück hier zeigt „Aktualisieren“ den neuen Stand.{' '}
                <Link href="/export/gitlab" className="font-medium text-primary underline-offset-2 hover:underline">Alle Vorschläge</Link>
            </p>
            <Button variant="ghost" icon={RotateCcw} onClick={reset} className="shrink-0">
                Beispiele zurücksetzen
            </Button>
        </aside>
    )
}
