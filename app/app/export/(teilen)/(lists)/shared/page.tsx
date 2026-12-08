import { PublishedShares } from '@teilen/components/export/published-shares'
import { ShareTabFrame } from '@teilen/components/export/share-tab-frame'

// „Veröffentlicht“ keeps the address /export/shared, as in the marketplace.
export default function PublishedPage() {
    return (
        <ShareTabFrame tab="published">
            <PublishedShares />
        </ShareTabFrame>
    )
}
