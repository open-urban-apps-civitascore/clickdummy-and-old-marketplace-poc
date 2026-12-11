import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

import { PageHeader } from '@teilen/components/ui/layout'
import { Pending } from '@teilen/components/ui/notice'

/** At once after the click, while the portal and the catalogue are read. */
export default function Loading() {
    return (
        <div className="flex flex-col gap-6">
            <Link href="/export/shared" className="inline-flex items-center gap-1 self-start text-sm font-medium text-primary underline-offset-2 hover:underline">
                <ArrowLeft aria-hidden className="size-4" />
                Zurück zu „Veröffentlicht“
            </Link>
            <PageHeader title="Texte ändern" />
            <Pending>Die Texte werden geladen …</Pending>
        </div>
    )
}
