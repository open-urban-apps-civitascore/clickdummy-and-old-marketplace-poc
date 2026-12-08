import { EndedShares } from '@teilen/components/export/ended-shares'
import { ShareTabFrame } from '@teilen/components/export/share-tab-frame'

/** „Beendet“: what was withdrawn, not accepted, removed or taken out of the catalogue. */
export default function EndedPage() {
    return (
        <ShareTabFrame tab="ended">
            <EndedShares />
        </ShareTabFrame>
    )
}
