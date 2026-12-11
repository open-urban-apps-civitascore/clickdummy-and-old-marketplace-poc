import type { BundleStatus, CatalogStatus } from '@teilen/lib/export/status'
import type { ExportTarget } from '@teilen/lib/export/config'
import { bundleBranch } from '@teilen/lib/export/config'
import { declineOf } from '@teilen/lib/export/declines'
import type { ExportMetadata } from '@teilen/lib/export/metadata'
import type { FilledSteckbrief } from '@teilen/lib/export/new-version'
import type { SharedPackageRow, ShareProposal } from '@teilen/lib/export/share-listing'
import { ELSEWHERE, HERE } from '@teilen/lib/played/datasets'

// PLAYED: what GitLab would hold, kept in the browser. Each share is a few proposals; the rows the
// marketplace reads are derived from them, so its own rules (tabs, stages, "du bist dran") decide.

export const PERSON = 'Maria Krause'
export const COLLEAGUE = 'Jonas Weber'
/** Drafts of started shares are kept in this browser under this tag. */
export const DRAFT_OWNER = 'gespielt-maria-krause'
const TEAM = 'katalog-team'
const BOT = 'oua-marktplatz'

export const PLAYED_TARGET: ExportTarget = { key: 'musterstadt', label: 'Paket-Ablage', url: '/export/gitlab', baseBranch: 'main', pathPrefix: 'packages' }

export type Kind = ShareProposal['kind'] | 'text'

export interface PlayedProposal {
    kind: Kind
    iid: number
    state: 'opened' | 'merged' | 'closed'
    createdAt: string
    closedAt?: string
    mergedAt?: string
    proposedBy: string
    /** Closed through the marketplace by this person. */
    withdrawnBy?: string
    /** The team's reason for a "no"; empty: none given. */
    reason?: string
    comments?: number
    /** Text proposals: the texts proposed. */
    texts?: Pick<FilledSteckbrief, 'displayName' | 'description' | 'keywords'> & { metadata: ExportMetadata }
}

export type PlayedSteckbrief = Omit<FilledSteckbrief, 'from' | 'targetKey' | 'full' | 'elsewhere'>

export interface PlayedShare {
    slug: string
    version: string
    datasetId?: string
    instance: string
    steckbrief: PlayedSteckbrief
    proposals: PlayedProposal[]
    /** The team took the listed entry out. */
    takenOut?: { reason?: string; at: string }
}

export interface World {
    shares: PlayedShare[]
    nextIid: number
}

export const proposalUrl = (iid: number) => `/export/gitlab/merge_requests/${iid}`

const ago = (now: number, days: number, hours = 0) => new Date(now - (days * 24 + hours) * 3600_000).toISOString()

function steckbrief(slug: string, displayName: string, description: string, extra: Partial<PlayedSteckbrief> = {}): PlayedSteckbrief {
    return {
        displayName, description, publisher: 'openurbanapps', slug, maintainer: 'Stadt Musterstadt', maintainerOrg: 'musterstadt',
        license: 'EUPL-1.2', keywords: '', metadata: { themes: ['umwelt-klima'] }, ...extra,
    }
}

/** The example shares, one per state worth looking at. */
/** The number of the first proposal, with examples or without. */
const FIRST_IID = 41

/** Nothing shared yet, as on a first visit. */
export const emptyWorld = (): World => ({ shares: [], nextIid: FIRST_IID })

export function seedWorld(now: number): World {
    let iid = FIRST_IID - 1
    const p = (kind: Kind, state: PlayedProposal['state'], days: number, rest: Partial<PlayedProposal> = {}): PlayedProposal => {
        iid += 1
        const createdAt = ago(now, days)
        const ended = ago(now, Math.max(days - 2, 0), days > 2 ? 0 : 1)
        return {
            kind, iid, state, createdAt, proposedBy: PERSON,
            ...(state === 'merged' ? { mergedAt: ended } : {}),
            ...(state === 'closed' ? { closedAt: ended } : {}),
            ...rest,
        }
    }
    const shares: PlayedShare[] = [
        // Waits for the package review.
        { slug: 'baumkataster', version: '1.0.0', datasetId: 'baumkataster', instance: HERE,
            steckbrief: steckbrief('baumkataster', 'Baumkataster Musterstadt', 'Stadtbäume mit Standort, Art und Pflanzjahr, als Karte und Schnittstelle.'),
            proposals: [p('bundle', 'opened', 1)] },
        // Package accepted: the person's move is the entry.
        { slug: 'luftqualitaet', version: '1.0.0', datasetId: 'luftqualitaet', instance: HERE,
            steckbrief: steckbrief('luftqualitaet', 'Luftqualität Musterstadt', 'Stickstoffdioxid und Feinstaub an vier Stationen, als Zeitreihen.'),
            proposals: [p('bundle', 'merged', 4)] },
        // A colleague's entry waits for its review.
        { slug: 'abfallbehaelter', version: '1.1.0', datasetId: 'abfall', instance: HERE,
            steckbrief: steckbrief('abfallbehaelter', 'Füllstand Abfallbehälter', 'Füllstände smarter Abfallbehälter, damit die Leerung nach Bedarf fährt.'),
            proposals: [p('bundle', 'merged', 9, { proposedBy: COLLEAGUE }), p('catalog', 'opened', 6, { proposedBy: COLLEAGUE })] },
        // The team said no to the package, with a reason.
        { slug: 'spielplaetze', version: '1.0.0', datasetId: 'spielplaetze', instance: HERE,
            steckbrief: steckbrief('spielplaetze', 'Spielplätze', 'Spielplätze mit Ausstattung und Altersgruppe.'),
            proposals: [p('bundle', 'closed', 5, { reason: 'Im Paket fehlt die Datenstruktur für die Ausstattung. Bitte ergänzen und als neue Version einreichen.', comments: 2 })] },
        // In the catalogue, with a text change waiting.
        { slug: 'radverkehr', version: '1.0.0', datasetId: 'radverkehr', instance: HERE,
            steckbrief: steckbrief('radverkehr', 'Radverkehrszählung Innenstadt', 'Zählstellen an sieben Knotenpunkten, stündlich aggregiert.', { metadata: { themes: ['mobilitaet-verkehr'] } }),
            proposals: [p('bundle', 'merged', 40), p('catalog', 'merged', 36), p('text', 'opened', 2, { texts: { displayName: 'Radverkehrszählung Innenstadt', description: 'Zählstellen an sieben Knotenpunkten, stündlich und täglich aggregiert.', keywords: 'radverkehr, zählstellen', metadata: { themes: ['mobilitaet-verkehr'] } } })] },
        // Shared elsewhere: listed, but not this instance's to change.
        { slug: 'pegelstaende', version: '2.0.0', instance: ELSEWHERE,
            steckbrief: steckbrief('pegelstaende', 'Pegelstände Musterbach', 'Wasserstände an drei Pegeln, alle 15 Minuten.', { maintainer: 'Stadt Musterbach', maintainerOrg: 'musterbach' }),
            proposals: [p('bundle', 'merged', 60, { proposedBy: 'Kim Berger' }), p('catalog', 'merged', 55, { proposedBy: 'Kim Berger' })] },
        // Withdrawn before any review.
        { slug: 'laermmessung', version: '1.0.0', datasetId: 'laerm', instance: HERE,
            steckbrief: steckbrief('laermmessung', 'Lärmmessung Hauptstraße', 'Schallpegel an zwei Messpunkten, minütlich.'),
            proposals: [p('bundle', 'closed', 20, { withdrawnBy: PERSON })] },
        // Listed once, then taken out by the team.
        { slug: 'parkhaeuser', version: '1.0.0', instance: HERE,
            steckbrief: steckbrief('parkhaeuser', 'Parkhäuser Altstadt', 'Freie Plätze in drei Parkhäusern.'),
            proposals: [p('bundle', 'merged', 90), p('catalog', 'merged', 85)],
            takenOut: { reason: 'Die Schnittstelle der Parkhäuser gibt es nicht mehr.', at: ago(now, 12) } },
    ]
    return { shares, nextIid: iid + 1 }
}

const newest = (proposals: readonly PlayedProposal[], kind: Kind) =>
    proposals.filter((proposal) => proposal.kind === kind).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

/** `instance`: where the share came from; the marketplace writes it into every proposal's description. */
function factsOf(proposal: PlayedProposal, instance: string): Omit<ShareProposal, 'kind'> {
    const team = proposal.state === 'closed' && !proposal.withdrawnBy
    return {
        iid: proposal.iid,
        url: proposalUrl(proposal.iid),
        state: proposal.state,
        createdAt: proposal.createdAt,
        ...(proposal.closedAt ? { closedAt: proposal.closedAt } : {}),
        ...(proposal.mergedAt ? { mergedAt: proposal.mergedAt, mergedBy: TEAM } : {}),
        ...(proposal.state === 'closed' ? { closedBy: team ? TEAM : BOT } : {}),
        ...(proposal.withdrawnBy ? { closedByBot: true, withdrawnBy: proposal.withdrawnBy } : {}),
        ...(team ? { reason: proposal.reason ? { kind: 'given' as const, text: proposal.reason } : { kind: 'none' as const } } : {}),
        proposedBy: proposal.proposedBy,
        comments: proposal.comments ?? 0,
        source: { kind: 'dataset' as const, instance },
    }
}

const shareProposal = (proposal: PlayedProposal, instance: string): Omit<ShareProposal, 'kind'> & { kind: Kind } => ({ kind: proposal.kind, ...factsOf(proposal, instance) })

export const packageIdOf = (share: Pick<PlayedShare, 'slug' | 'steckbrief'>) => `urn:${share.steckbrief.publisher}:usecase:${share.slug}`

export function catalogOf(share: PlayedShare): CatalogStatus {
    const [entry] = newest(share.proposals, 'catalog')
    const merged = share.proposals.some((proposal) => proposal.kind === 'catalog' && proposal.state === 'merged')
    if (entry?.state === 'opened') return { state: 'mr-open', mrUrl: proposalUrl(entry.iid) }
    if (merged && share.takenOut) return { state: 'withdrawn', takenOut: { version: share.version, ...(share.takenOut.reason ? { reason: share.takenOut.reason } : {}) } }
    if (merged) return { state: 'listed', mrUrl: proposalUrl(newest(share.proposals.filter((proposal) => proposal.state === 'merged'), 'catalog')[0].iid), maintainer: share.steckbrief.maintainer }
    if (entry?.state === 'closed' && !entry.withdrawnBy) return { state: 'declined', mrUrl: proposalUrl(entry.iid), declined: declineOf(shareProposal(entry, share.instance)) }
    return { state: 'none' }
}

function bundleOf(share: PlayedShare, merged: PlayedProposal): BundleStatus {
    const [removal] = newest(share.proposals, 'removal')
    const removalState = removal && {
        state: removal.state,
        mrUrl: proposalUrl(removal.iid),
        ...(removal.state === 'closed' && !removal.withdrawnBy ? { declined: declineOf(shareProposal(removal, share.instance)) } : {}),
    }
    if (removal?.state === 'merged') return { state: 'none', reason: 'no-package', detail: 'Im Ablageort liegt kein Paket mehr für diese Version', removal: removalState }
    return {
        state: 'on-base', sha: `played${merged.iid}`, packageId: packageIdOf(share),
        verification: { state: 'verified', mergedMrUrl: proposalUrl(merged.iid) },
        ...(removalState ? { removal: removalState } : {}),
    }
}

/** One row as the marketplace's listing would read it from GitLab. */
export function rowOf(share: PlayedShare, target: ExportTarget = PLAYED_TARGET): SharedPackageRow {
    const bundles = newest(share.proposals, 'bundle')
    const mr = bundles.find((proposal) => proposal.state === 'opened') ?? bundles.find((proposal) => proposal.state === 'merged') ?? bundles[0]
    const merged = mr.state === 'merged'
    const bundle = merged ? bundleOf(share, mr) : undefined
    const listedPackage = bundle?.state === 'on-base'
    const [text] = newest(share.proposals, 'text')
    const catalog = listedPackage ? catalogOf(share) : undefined
    const textChange = text && text.state !== 'merged' && catalog?.state === 'listed' ? factsOf(text, share.instance) : undefined
    return {
        key: `${target.key}#${bundleBranch(share.slug, share.version)}`,
        targetKey: target.key,
        targetLabel: target.label,
        slug: share.slug,
        version: share.version,
        displayName: share.steckbrief.displayName,
        bundleMr: { url: proposalUrl(mr.iid), state: mr.state },
        folderUrl: proposalUrl(mr.iid),
        ...(mr.state === 'closed' && mr.withdrawnBy ? { withdrawn: true } : {}),
        ...(bundle ? { bundle } : {}),
        ...(catalog ? { catalog, packageId: packageIdOf(share) } : {}),
        source: { kind: 'dataset', ...(share.datasetId ? { id: share.datasetId } : {}), instance: share.instance },
        proposedBy: mr.proposedBy,
        proposals: share.proposals.filter((proposal) => proposal.kind !== 'text').map((proposal) => shareProposal(proposal, share.instance) as ShareProposal),
        ...(textChange ? { textChange } : {}),
    }
}

export const rowsOf = (world: World) => world.shares.map((share) => rowOf(share))

export function findShare(world: World, slug: string, version: string): PlayedShare | undefined {
    return world.shares.find((share) => share.slug === slug && share.version === version)
}

export function findProposal(world: World, iid: number): { share: PlayedShare; proposal: PlayedProposal } | undefined {
    for (const share of world.shares) {
        const proposal = share.proposals.find((candidate) => candidate.iid === iid)
        if (proposal) return { share, proposal }
    }
    return undefined
}

/** Changes one share; everything else stays the same object. */
export function withShare(world: World, slug: string, version: string, change: (share: PlayedShare) => PlayedShare): World {
    return { ...world, shares: world.shares.map((share) => (share.slug === slug && share.version === version ? change(share) : share)) }
}

export function addProposal(world: World, slug: string, version: string, proposal: Omit<PlayedProposal, 'iid'>): { world: World; iid: number } {
    const iid = world.nextIid
    const next = withShare({ ...world, nextIid: iid + 1 }, slug, version, (share) => ({ ...share, proposals: [...share.proposals, { ...proposal, iid }] }))
    return { world: next, iid }
}

export function setProposal(world: World, iid: number, change: Partial<PlayedProposal>): World {
    const found = findProposal(world, iid)
    if (!found) return world
    return withShare(world, found.share.slug, found.share.version, (share) => ({
        ...share,
        proposals: share.proposals.map((proposal) => (proposal.iid === iid ? { ...proposal, ...change } : proposal)),
    }))
}

// The catalogue team's moves, as it would make them in GitLab.

export function teamAccepts(world: World, iid: number, now: number): World {
    const found = findProposal(world, iid)
    if (!found || found.proposal.state !== 'opened') return world
    let next = setProposal(world, iid, { state: 'merged', mergedAt: new Date(now).toISOString() })
    // Accepted texts become the entry's texts.
    if (found.proposal.kind === 'text' && found.proposal.texts) {
        const texts = found.proposal.texts
        next = withShare(next, found.share.slug, found.share.version, (share) => ({ ...share, steckbrief: { ...share.steckbrief, ...texts } }))
    }
    return next
}

export function teamDeclines(world: World, iid: number, reason: string, now: number): World {
    const found = findProposal(world, iid)
    if (!found || found.proposal.state !== 'opened') return world
    return setProposal(world, iid, { state: 'closed', closedAt: new Date(now).toISOString(), reason: reason.trim(), comments: (found.proposal.comments ?? 0) + (reason.trim() ? 1 : 0) })
}

export function teamTakesOut(world: World, slug: string, version: string, reason: string, now: number): World {
    return withShare(world, slug, version, (share) => ({ ...share, takenOut: { ...(reason.trim() ? { reason: reason.trim() } : {}), at: new Date(now).toISOString() } }))
}

export function withdraw(world: World, iids: readonly number[], person: string, now: number): World {
    return iids.reduce((next, iid) => setProposal(next, iid, { state: 'closed', closedAt: new Date(now).toISOString(), withdrawnBy: person }), world)
}
