import { MarketplacePageShell } from '@/components/marketplace/page-shell'
import { ShareListingProvider } from '@teilen/components/export/share-listing-provider'
import { PlayedNote } from '@teilen/components/played/played-note'
import { DRAFT_OWNER, PERSON } from '@teilen/lib/played/world'

// Rendered on request, as in the marketplace: the wizard reads its step from the address.
export const dynamic = 'force-dynamic'

/**
 * „Teilen“ from the marketplace (`teilen/`), played without GitLab: the lists and the wizard share one
 * reading of what was shared, as there. The played note at the foot is the clickdummy's only addition.
 */
export default function TeilenLayout({ children }: { children: React.ReactNode }) {
    return (
        <MarketplacePageShell breadcrumb="Teilen">
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
                <ShareListingProvider person={PERSON} draftOwner={DRAFT_OWNER}>
                    {children}
                </ShareListingProvider>
                <PlayedNote />
            </div>
        </MarketplacePageShell>
    )
}
