import { SharePageHead } from '@teilen/components/export/share-tab-frame'
import { ShareTabsBar } from '@teilen/components/export/share-tabs-nav'

/** As the marketplace's lists layout, with sharing set up and the right to share. */
export default function ShareListsLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-6">
            <SharePageHead />
            <ShareTabsBar enabled />
            {children}
        </div>
    )
}
