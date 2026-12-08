import Link from 'next/link'

import { EmptyState } from '@teilen/components/ui/layout'
import { DECLINE_DAYS } from '@teilen/lib/export/declines'
import type { ShareTab } from '@teilen/lib/export/share-tabs'
import { WIZARD_PATH } from '@teilen/lib/export/wizard-address'

// No hooks and no server code: pages, lists and tests render these alike.

export const TAB_LEADS: Record<ShareTab, string> = {
    'in-progress':
        'Was angefangen oder eingereicht ist, aber noch nicht im Katalog steht. Bei jedem Eintrag steht, wer als Nächstes dran ist. ' +
        `Nimmt das Katalog-Team etwas nicht an, bleibt es noch ${DECLINE_DAYS} Tage hier - und dauerhaft unter „Beendet“.`,
    published: 'Was aus dieser Instanz im Katalog steht - beide Prüfungen sind durch. Herausnehmen kann einen Eintrag nur das Katalog-Team.',
    ended: 'Was zurückgezogen, nicht angenommen, entfernt oder aus dem Katalog genommen wurde, mit Datum und Namen, soweit GitLab sie kennt. Dort bleibt alles erhalten.',
}

export const TAB_TITLES: Record<ShareTab, string> = { 'in-progress': 'In Arbeit', published: 'Veröffentlicht', ended: 'Beendet' }

const EMPTY: Record<ShareTab, { title: string; body?: string; toWizard: boolean }> = {
    'in-progress': {
        title: 'Gerade ist nichts in Arbeit.',
        body: 'Was du anfängst oder einreichst, steht hier, bis es im Katalog ist.',
        toWizard: true,
    },
    published: {
        title: 'Von dieser Instanz steht noch nichts im Katalog.',
        body: 'Ein Paket kommt hierher, wenn beide Prüfungen durch sind - den Stand siehst du unter „In Arbeit“.',
        toWizard: true,
    },
    ended: { title: 'Noch nichts beendet.', toWizard: false },
}

export function EmptyTab({ tab }: { tab: ShareTab }) {
    const { title, body, toWizard } = EMPTY[tab]
    return (
        <EmptyState
            action={
                toWizard ? (
                    <Link href={WIZARD_PATH} className="font-medium text-primary underline-offset-2 hover:underline">
                        Neues Paket teilen
                    </Link>
                ) : undefined
            }
        >
            <span className="block font-medium text-foreground">{title}</span>
            {body && <span className="mt-1 block">{body}</span>}
        </EmptyState>
    )
}
