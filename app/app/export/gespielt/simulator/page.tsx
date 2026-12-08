import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

type Query = Record<string, string | string[] | undefined>

/** PLAYED: where the demo-data simulator would open with a draft to adjust. */
export default async function PlayedSimulatorPage({ searchParams }: { searchParams: Promise<Query> }) {
    const { quelle } = await searchParams
    return (
        <main className="min-h-screen bg-muted/40">
            <header className="border-b bg-card px-6 py-3 text-sm">
                <span className="font-semibold">Demo-Daten-Simulator</span> <span className="text-muted-foreground">- nachgestellt im Klickdummy</span>
            </header>
            <div className="mx-auto flex max-w-3xl flex-col gap-4 px-6 py-8 text-sm">
                <Link href="/export/new" className="inline-flex items-center gap-1 self-start font-medium text-primary underline-offset-2 hover:underline">
                    <ArrowLeft aria-hidden className="size-4" />
                    Zurück zum Teilen
                </Link>
                <h1 className="text-2xl font-semibold">Simulation anpassen</h1>
                <p className="text-muted-foreground">
                    Hier öffnet sich der Simulator mit dem Vorschlag für die Datenquelle{typeof quelle === 'string' ? ` „${quelle}“` : ''}: welche
                    Werte, wie viele, wie oft. Im Klickdummy ist er nicht angebunden.
                </p>
            </div>
        </main>
    )
}
