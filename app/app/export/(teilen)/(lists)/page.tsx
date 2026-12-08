import { InProgressTab } from '@teilen/components/export/in-progress'
import { ShareTabFrame } from '@teilen/components/export/share-tab-frame'
import { PLAYED_DATASETS } from '@teilen/lib/played/datasets'

/** „In Arbeit“: what was started or submitted and is not in the catalogue yet. */
export default function InProgressPage() {
    return (
        <ShareTabFrame tab="in-progress">
            <InProgressTab enabled datasets={PLAYED_DATASETS.map(({ id, name }) => ({ id, name }))} />
        </ShareTabFrame>
    )
}
