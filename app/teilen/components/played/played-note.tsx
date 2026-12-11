'use client'

import Link from 'next/link'
import { Eraser, RotateCcw } from 'lucide-react'

import { Button } from '@teilen/components/ui/button'
import { clearWorld, resetWorld } from '@teilen/lib/played/store'
import { PERSON } from '@teilen/lib/played/world'

const DRAFTS = 'marketplace.share-draft.v1:'

/** The clickdummy's own line: what is played, a start without the example shares and the way back to them. */
export function PlayedNote() {
    const restart = (world: () => void) => {
        for (const key of Object.keys(window.localStorage)) if (key.startsWith(DRAFTS)) window.localStorage.removeItem(key)
        world()
        window.location.reload()
    }
    return (
        <aside className="flex flex-col gap-2 rounded-xl border border-dashed px-5 py-4 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>
                Klickdummy: Teilen läuft hier ohne GitLab, angemeldet als {PERSON}. „In GitLab ansehen“ führt auf eine nachgestellte
                Seite - dort nimmst du als Katalog-Team an oder lehnst ab. Zurück hier liest die Seite den Stand neu.{' '}
                <Link href="/export/gitlab" className="font-medium text-primary underline-offset-2 hover:underline">Alle Vorschläge</Link>
            </p>
            <div className="flex shrink-0 flex-wrap gap-x-4 gap-y-1">
                <Button variant="ghost" icon={Eraser} onClick={() => restart(clearWorld)}>
                    Ohne Beispiele starten
                </Button>
                <Button variant="ghost" icon={RotateCcw} onClick={() => restart(resetWorld)}>
                    Beispiele zurücksetzen
                </Button>
            </div>
        </aside>
    )
}
