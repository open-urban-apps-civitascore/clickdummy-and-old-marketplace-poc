'use client'

import { useState } from 'react'

import { useShareView } from '@teilen/components/export/share-listing-provider'
import { Disclosure } from '@teilen/components/ui/disclosure'
import { NumberedSteps } from '@teilen/components/ui/numbered-steps'
import { proposerLine } from '@teilen/lib/export/proposer'

/** The four steps of sharing, by the names the progress line uses (`STAGES`). */
export const SHARE_PROCESS_STEPS = [
    { title: 'Paket einreichen', body: 'Du wählst einen Datensatz und ergänzt den Steckbrief. Daraus entsteht das Paket, das du zur Prüfung einreichst.' },
    { title: 'Paket-Prüfung', body: 'Das Katalog-Team sieht sich die Bausteine bei GitLab an und nimmt das Paket an.' },
    { title: 'Katalog-Eintrag vorschlagen', body: 'Mit einem Klick schlägst du den Eintrag vor, der auf die angenommene Version zeigt.' },
    { title: 'Eintrags-Prüfung', body: 'Nimmt das Katalog-Team den Eintrag an, steht der Anwendungsfall im Katalog und andere können ihn nachnutzen.' },
]

const GROUPS = [
    { title: 'Das Paket', steps: SHARE_PROCESS_STEPS.slice(0, 2), start: 1 },
    { title: 'Der Katalog-Eintrag', steps: SHARE_PROCESS_STEPS.slice(2), start: 3 },
]

/**
 * Whether „So läuft Teilen ab“ opens by itself: only once it is known that
 * this instance has nothing in progress and nothing published - a first
 * visit, a demo visitor. While the browser or GitLab is still read, or when
 * GitLab could not be read, it stays folded, so it never jumps open and shut.
 * Decided from the lists, no stored setting (decision of 18.10.).
 */
export function shareProcessOpens(view: {
    enabled: boolean
    draftsReady: boolean
    rows: unknown[] | null
    error?: string
    counts: { inProgress: number; published: number }
}): boolean {
    if (!view.draftsReady) return false
    if (view.enabled && (view.rows === null || view.error)) return false
    return view.counts.inProgress === 0 && view.counts.published === 0
}

/** The block itself, open or folded; server-renderable, for the page and its tests. */
export function ShareProcessBlock({ open, onOpenChange, person }: { open: boolean; onOpenChange?: (open: boolean) => void; person?: string }) {
    return (
        <section className="rounded-xl border bg-card px-5 py-4">
            <Disclosure summary="So läuft Teilen ab" open={open} onOpenChange={onOpenChange} summaryClassName="text-sm font-medium text-foreground">
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                    Ein geteilter Anwendungsfall hat zwei Teile: das <strong className="font-medium text-foreground">Paket</strong> mit seinen Bausteinen wie
                    Datenstruktur, Mapping und Pipeline, das bei GitLab abgelegt wird, und den{' '}
                    <strong className="font-medium text-foreground">Katalog-Eintrag</strong>, über den andere es im Marktplatz finden. Das Katalog-Team
                    prüft beide - erst das Paket, dann den Eintrag.
                </p>
                <div className="mt-6 grid gap-8 lg:grid-cols-2">
                    {GROUPS.map((group) => (
                        <div key={group.title}>
                            <p className="text-sm font-semibold text-foreground">{group.title}</p>
                            {/* The same look as the front page's „So funktioniert’s“; the titles are no headings of their own here. */}
                            <NumberedSteps steps={group.steps} start={group.start} titleAs="p" className="mt-3" />
                        </div>
                    ))}
                </div>
                <div className="mt-6 flex flex-col gap-1 text-sm text-muted-foreground">
                    <p>Geteilt wird der Aufbau, nie die Daten.</p>
                    <p>{proposerLine(person)}</p>
                </div>
            </Disclosure>
        </section>
    )
}

/**
 * „So läuft Teilen ab“ under the tab bar (decision of 18.10.): open for
 * whoever has nothing here yet, otherwise one line that opens on click. Once
 * the person opened or folded it, that holds for the visit.
 */
export function ShareProcess({ enabled }: { enabled: boolean }) {
    const view = useShareView(enabled)
    const [chosen, setChosen] = useState<boolean>()
    const opens = shareProcessOpens({ enabled, draftsReady: view.draftsReady, rows: view.rows, error: view.error, counts: view.tabs.counts })
    return <ShareProcessBlock open={chosen ?? opens} onOpenChange={setChosen} person={view.person} />
}
