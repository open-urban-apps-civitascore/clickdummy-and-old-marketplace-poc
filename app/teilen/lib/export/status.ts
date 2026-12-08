import type { Decline } from '@teilen/lib/export/declines'

// PLAYED: the marketplace's types only; nothing is read from GitLab here.

/** Base-branch package folder vs. its merge, by tree id, so the catalogue lists what the review saw. */
export interface BundleVerification {
    state: 'verified' | 'changed-after-merge' | 'no-merge-request' | 'unverifiable'
    changedInReview?: boolean
    mergedMrUrl?: string
}

export interface BundleStatus {
    state: 'none' | 'mr-open' | 'on-base'
    mrUrl?: string
    /** The base-branch head: the commit a catalogue entry pins. */
    sha?: string
    packageId?: string
    verification?: BundleVerification
    detail?: string
    reason?: 'no-base-branch' | 'no-package' | 'bad-manifest' | 'other-version'
    onBase?: { id: string; version: string }
    /** The package proposal was turned down, so the version is used up; `mrUrl` names it. */
    declined?: Decline
    /** Newest proposal to remove the version again, any state; not read while a package proposal is open. */
    removal?: { state: string; mrUrl: string; declined?: Decline }
}

/** `withdrawn` (taken out by the catalogue team) and `declined` are final for that version. */
export interface CatalogStatus {
    state: 'unconfigured' | 'none' | 'mr-open' | 'listed' | 'withdrawn' | 'declined'
    mrUrl?: string
    declined?: Decline
    /** A version the catalogue team took out; on `none` another one, so this one may still be proposed. */
    takenOut?: { version: string; reason?: string }
    /** For `mr-open`: merging it would bring back a version taken out. */
    bringsBack?: boolean
    maintainer?: string
    /** On `none` and `declined`: the newer version the catalogue lists, also one pinned by hand from elsewhere. */
    newerListed?: string
}
