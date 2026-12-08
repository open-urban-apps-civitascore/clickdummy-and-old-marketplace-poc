import type { BundleStatus, CatalogStatus } from '@teilen/lib/export/status'
import type { DeclineReason, ShareSource } from '@teilen/lib/export/merge-request-text'

// PLAYED: the marketplace's types only. Its reading of GitLab is replaced by the played world (lib/played).


export interface ShareProposal {
    kind: 'bundle' | 'catalog' | 'removal'
    iid: number
    url: string
    state: string
    createdAt?: string
    closedAt?: string
    mergedAt?: string
    /** GitLab username. */
    closedBy?: string
    /** GitLab username. */
    mergedBy?: string
    /** Also a close by hand through the bot account; only `withdrawnBy` means withdrawn. */
    closedByBot?: boolean
    proposedBy?: string
    withdrawnBy?: string
    reason?: DeclineReason
    comments?: number
    source?: ShareSource
}

export interface SharedPackageRow {
    /** `<target url>#<branch>` */
    key: string
    targetKey: string
    targetLabel: string
    slug: string
    version: string
    displayName: string
    /** Open, else merged, else newest. */
    bundleMr: { url: string; state: string }
    withdrawn?: boolean
    bundle?: BundleStatus
    catalog?: CatalogStatus
    packageId?: string
    problem?: string
    folderUrl?: string
    source?: ShareSource
    proposedBy?: string
    proposals?: ShareProposal[]
    /** The newest proposal to change this listed version's texts, unless accepted. */
    textChange?: Omit<ShareProposal, 'kind'>
}

export interface ShareListing {
    rows: SharedPackageRow[]
    instance?: string
    /** Link to older proposals at GitLab; set only where the listing was cut at `AUTHOR_PAGES`. */
    older?: string
    error?: string
    /** When the rows were read; older than now where GitLab asked to wait and the last reading is shown. */
    readAt?: string
    /** Where GitLab tells what the catalogue team changed by hand, and when. */
    catalogHistory?: string
}
