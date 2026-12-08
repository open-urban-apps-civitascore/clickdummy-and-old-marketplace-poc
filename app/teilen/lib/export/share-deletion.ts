// PLAYED: the marketplace's types only; withdrawing and removing are played in lib/played.

/** `withdraw` only closes proposals; `remove` also proposes removing the version; `none`: see `reason`. */
export type DeletionKind = 'withdraw' | 'remove' | 'none'

/** Where a merged version has an open proposal: withdraw only that (`proposal`), or the version too. */
export type DeletionScope = 'proposal' | 'version'

export const DELETION_SCOPES: readonly DeletionScope[] = ['proposal', 'version']

export interface DeletionPlan {
    kind: DeletionKind
    closes: { what: 'bundle' | 'catalog'; ref: string; url: string }[]
    listed?: boolean
    takenOut?: boolean
    accepted?: boolean
    scope?: DeletionScope
    /** `previous`: the folder held something before the merge; `restores`: that version. */
    removal?: { folder: string; previous: boolean; restores?: string; files: number; mergedUrl: string }
    reason?: string
    mrUrl?: string
    proposedBy?: string
    /** Proposed for someone other than the person asking. */
    byOther?: boolean
    fingerprint: string
}

export interface DeletionResult {
    status: 'ok' | 'changed' | 'unchanged' | 'error' | 'forbidden' | 'unconfigured' | 'invalid'
    detail: string
    mrUrl?: string
    /** The current plan, when it no longer matches the confirmed one. */
    plan?: DeletionPlan
    alternative?: DeletionPlan
    /** Failed after closing something, which stays closed. */
    partial?: boolean
}
