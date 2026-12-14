import { useCaseSlugPattern } from '@teilen/lib/catalog/use-case-id'
import { bundleBranch, packageDir } from '@teilen/lib/export/config'
import { removalDeclineShown } from '@teilen/lib/export/declines'
import type { FollowedDecline } from '@teilen/lib/export/new-version'
import type { DeletionPlan, DeletionResult, DeletionScope } from '@teilen/lib/export/share-deletion'
import { mergeRequestRef } from '@teilen/lib/export/share-state'
import type { DemoSource } from '@teilen/lib/export/simulations'
import type { BundleStatus, CatalogStatus } from '@teilen/lib/export/status'
import { HERE, playedDataset } from '@teilen/lib/played/datasets'
import { played, readWorld, writeWorld } from '@teilen/lib/played/store'
import {
    addProposal, catalogOf, findShare, PERSON, PLAYED_TARGET, proposalUrl, rowOf, withdraw,
    type PlayedProposal, type PlayedShare, type World,
} from '@teilen/lib/played/world'

// PLAYED: the marketplace's server actions, same names and answers, worked out on the played world in the browser.

export type ExportIntent = 'preview' | 'bundle' | 'catalog' | 'status'

export interface PreviewSummary {
    packageDir: string
    branch: string
    files: { path: string; bytes: number }[]
    manifest: { id: string; displayName: string; version: string } & Record<string, unknown>
    identities: { kind: 'datastructure' | 'mapping' | 'datasource' | 'datasink'; title: string; from?: string; to: string; kept: boolean }[]
    stripped: { file: string; field: string; reason: 'secret' | 'masked' | 'credential-in-url' }[]
    parameters: { file: string; fields: string[] }[]
    warnings: string[]
    /** Package validator failures; a merge request is refused while any exist. */
    errors: string[]
    demo: { scenarios: number; streams: number }
}

export interface ExportActionResult {
    intent: ExportIntent
    status: 'ok' | 'error' | 'invalid' | 'unconfigured' | 'forbidden' | 'already-open' | 'not-merged' | 'unchanged' | 'declined'
    detail: string
    preview?: PreviewSummary
    mrUrl?: string
    bundle?: BundleStatus
    catalog?: CatalogStatus
    /** Refused beside another open proposal; the page then reads its listing again. */
    busy?: boolean
    follows?: FollowedDecline
}

/** `type` for the code, `kind` as the page shows it. */
export interface InventoryArtifact {
    type: 'structure' | 'source' | 'mapping' | 'sink' | 'pipeline' | 'api' | 'style' | 'layer'
    kind: string
    name: string
    group?: 'map'
    depth?: 1 | 2
    detail?: string
    standard?: string
    /** `name` was made up or is the portal's default. */
    unnamed?: boolean
}

export interface DemoInventory {
    sources: DemoSource[]
    problem?: string
    simulatorUi?: string
}

/** Where the played simulator page lives. */
export const PLAYED_SIMULATOR = '/export/gespielt/simulator'

const SEGMENT = /^[a-z0-9]{2,40}$/
const VERSION = /^\d+\.\d+\.\d+$/

const field = (data: FormData, name: string) => {
    const value = data.get(name)
    return typeof value === 'string' ? value.trim() : ''
}

const ref = (url: string | undefined) => {
    const iid = url?.match(/\/merge_requests\/(\d+)/)?.[1]
    return iid ? ` (Vorschlag !${iid})` : ''
}

function sentenceOf(text: string): string {
    return /[.!?]$/.test(text) ? text : `${text}.`
}

function hasDecline(bundle: BundleStatus, catalog: CatalogStatus): boolean {
    return Boolean(bundle.declined || catalog.state === 'declined' || removalDeclineShown(bundle, catalog))
}

function statusLine(bundle: BundleStatus, catalog: CatalogStatus): string {
    const removal = removalDeclineShown(bundle, catalog)
    const first =
        bundle.state === 'mr-open'
            ? 'Paket in Prüfung.'
            : bundle.state === 'on-base'
              ? removal
                  ? `Paket angenommen. Entfernen nicht angenommen (Vorschlag !${removal.iid}).`
                  : 'Paket angenommen.'
              : bundle.declined
                ? `Paket nicht angenommen (Vorschlag !${bundle.declined.iid}).`
                : sentenceOf(bundle.detail ?? 'Noch kein Paket im Ablageort.')
    const second =
        catalog.state === 'listed'
            ? 'Im Katalog.'
            : catalog.state === 'mr-open'
              ? 'Katalog-Eintrag in Prüfung.'
              : catalog.state === 'withdrawn'
                ? 'Aus dem Katalog genommen.'
                : catalog.state === 'declined'
                  ? 'Katalog-Eintrag nicht angenommen.'
                  : 'Noch nicht im Katalog.'
    return `${first} ${second}`
}

/** Where a version stands, as the status check reads it. */
function statusOf(share: PlayedShare | undefined): { bundle: BundleStatus; catalog: CatalogStatus } {
    if (!share) return { bundle: { state: 'none', detail: 'Noch kein Paket im Ablageort' }, catalog: { state: 'none' } }
    const row = rowOf(share)
    if (row.bundle) return { bundle: row.bundle, catalog: row.catalog ?? { state: 'none' } }
    const open = row.bundleMr.state === 'opened'
    const declined = row.proposals?.find((proposal) => proposal.kind === 'bundle' && proposal.state === 'closed' && !proposal.withdrawnBy)
    return {
        bundle: open
            ? { state: 'mr-open', mrUrl: row.bundleMr.url }
            : declined
              ? { state: 'none', declined: { iid: declined.iid, mrUrl: declined.url, reason: declined.reason ?? { kind: 'none' }, ...(declined.closedAt ? { closedAt: declined.closedAt } : {}) } }
              : { state: 'none', detail: 'Noch kein Paket im Ablageort' },
        catalog: { state: 'none' },
    }
}

function preview(data: FormData, slug: string, version: string, publisher: string): PreviewSummary {
    const dataset = playedDataset(field(data, 'datasetId'))
    const dir = packageDir(PLAYED_TARGET, slug)
    const parts = dataset?.artifacts.filter((artifact) => ['structure', 'source', 'mapping', 'sink'].includes(artifact.type)) ?? []
    const kindOf = { structure: 'datastructure', source: 'datasource', mapping: 'mapping', sink: 'datasink' } as const
    const streams = (JSON.parse(field(data, 'demoStreams') || '[]') as { streams?: unknown[]; generated?: unknown }[]).reduce((sum, source) => sum + (source.streams?.length ?? 0) + (source.generated ? 1 : 0), 0)
    const fileOf = (name: string, kind: string) => `core-ir/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${kind}.json`
    return {
        packageDir: dir,
        branch: bundleBranch(slug, version),
        files: [
            { path: 'core-ir/manifest.json', bytes: 2140 },
            { path: 'README.md', bytes: 1310 },
            ...parts.map((part) => ({ path: fileOf(part.name, kindOf[part.type as keyof typeof kindOf]), bytes: 900 + part.name.length * 37 })),
        ],
        manifest: { id: `urn:${publisher}:usecase:${slug}`, displayName: field(data, 'displayName'), version },
        identities: parts.map((part) => {
            const kind = kindOf[part.type as keyof typeof kindOf]
            return { kind, title: part.name, to: `urn:${publisher}:${kind}:${slug}:${part.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`, kept: false }
        }),
        stripped: parts.some((part) => part.type === 'source') ? [{ file: 'core-ir/datasource.json', field: 'password', reason: 'secret' }] : [],
        parameters: parts.some((part) => part.type === 'source') ? [{ file: 'core-ir/datasource.json', fields: ['urls'] }] : [],
        warnings: dataset?.warnings ?? [],
        errors: [],
        demo: { scenarios: streams ? 1 : 0, streams },
    }
}

function submit(world: World, data: FormData, slug: string, version: string, publisher: string): { world: World; result: ExportActionResult } {
    const share = findShare(world, slug, version)
    const status = statusOf(share)
    if (status.bundle.state === 'on-base') {
        return { world, result: { intent: 'bundle', status: 'unchanged', detail: `Version ${version} ist schon angenommen - Änderungen gehen jetzt nur noch mit einer neuen Version.`, bundle: status.bundle } }
    }
    if (status.bundle.state === 'mr-open') {
        return { world, result: { intent: 'bundle', status: 'already-open', detail: `Für Version ${version} ist schon ein Vorschlag in Prüfung${ref(status.bundle.mrUrl)}.`, mrUrl: status.bundle.mrUrl, bundle: status.bundle } }
    }
    const other = world.shares.find((candidate) => candidate.slug === slug && candidate.version !== version && rowOf(candidate).bundleMr.state === 'opened')
    if (other) {
        return { world, result: { intent: 'bundle', status: 'already-open', busy: true, detail: `Für „${slug}“ ist schon Version ${other.version} in Prüfung${ref(rowOf(other).bundleMr.url)}. Die nächste Version geht, sobald das Katalog-Team entschieden hat.` } }
    }
    if (status.bundle.declined) {
        return { world, result: { intent: 'bundle', status: 'declined', detail: `Version ${version} hat das Katalog-Team nicht angenommen - sie ist damit verbraucht. Bitte als neue Version teilen.`, bundle: status.bundle } }
    }
    const now = new Date().toISOString()
    const proposal: Omit<PlayedProposal, 'iid'> = { kind: 'bundle', state: 'opened', createdAt: now, proposedBy: PERSON }
    const metadata = JSON.parse(field(data, 'catalogMetadata') || '{}') as PlayedShare['steckbrief']['metadata']
    const steckbrief: PlayedShare['steckbrief'] = {
        displayName: field(data, 'displayName'), description: field(data, 'description'), publisher, slug,
        ...(field(data, 'domain') ? { domain: field(data, 'domain') } : {}),
        maintainer: field(data, 'maintainer'), ...(field(data, 'maintainerOrg') ? { maintainerOrg: field(data, 'maintainerOrg') } : {}),
        license: field(data, 'license') || 'EUPL-1.2', keywords: field(data, 'keywords'), metadata,
    }
    const base: World = share
        ? world
        : { ...world, shares: [...world.shares, { slug, version, datasetId: field(data, 'datasetId'), instance: HERE, steckbrief, proposals: [] }] }
    const { world: next, iid } = addProposal(base, slug, version, proposal)
    const mrUrl = proposalUrl(iid)
    return {
        world: next,
        result: {
            intent: 'bundle', status: 'ok', mrUrl, bundle: { state: 'mr-open', mrUrl },
            detail: `Zur Prüfung eingereicht (Vorschlag !${iid}). Sobald das Katalog-Team das Paket angenommen hat, schlägst du unter „In Arbeit“ den Katalog-Eintrag vor.`,
        },
    }
}

function proposeEntry(world: World, slug: string, version: string): { world: World; result: ExportActionResult } {
    const share = findShare(world, slug, version)
    const { bundle } = statusOf(share)
    if (!share || bundle.state !== 'on-base') {
        return { world, result: { intent: 'catalog', status: 'not-merged', detail: 'Kein Katalog-Eintrag: Das Paket ist noch nicht angenommen.', bundle } }
    }
    const catalog = catalogOf(share)
    if (catalog.state === 'listed') return { world, result: { intent: 'catalog', status: 'unchanged', detail: 'Diese Version steht schon im Katalog.', bundle, catalog } }
    if (catalog.state === 'mr-open') {
        return { world, result: { intent: 'catalog', status: 'already-open', detail: `Für diese Version ist schon ein Katalog-Eintrag in Prüfung${ref(catalog.mrUrl)}.`, mrUrl: catalog.mrUrl, bundle } }
    }
    if (catalog.state === 'withdrawn') {
        return { world, result: { intent: 'catalog', status: 'invalid', detail: `Dieser Eintrag wurde aus dem Katalog zurückgezogen${catalog.takenOut?.reason ? `: ${catalog.takenOut.reason}` : ''}. Ein erneutes Teilen macht ihn nicht wieder sichtbar - bitte beim Katalog-Team nachfragen.`, bundle, catalog } }
    }
    const { world: next, iid } = addProposal(world, slug, version, { kind: 'catalog', state: 'opened', createdAt: new Date().toISOString(), proposedBy: PERSON })
    const mrUrl = proposalUrl(iid)
    return {
        world: next,
        result: {
            intent: 'catalog', status: 'ok', mrUrl, bundle, catalog: { state: 'mr-open', mrUrl },
            detail: `Katalog-Eintrag vorgeschlagen (Vorschlag !${iid}). Sobald das Katalog-Team ihn annimmt, steht der Anwendungsfall im Katalog und lässt sich installieren.`,
        },
    }
}

export async function exportAction(_prev: ExportActionResult | null, data: FormData): Promise<ExportActionResult> {
    const raw = field(data, 'intent')
    const intent: ExportIntent = raw === 'bundle' || raw === 'catalog' || raw === 'status' ? raw : 'preview'
    const invalid = (detail: string) => played<ExportActionResult>({ intent, status: 'invalid', detail })
    if (!field(data, 'datasetId')) return invalid('Bitte einen Datensatz auswählen.')
    const publisher = field(data, 'publisher').toLowerCase()
    if (!SEGMENT.test(publisher)) return invalid('Herausgeber-Kürzel: 2 bis 40 Kleinbuchstaben oder Ziffern.')
    const slug = field(data, 'slug').toLowerCase()
    if (!useCaseSlugPattern.test(slug)) return invalid('Kurzname: 2 bis 60 Kleinbuchstaben, Ziffern oder Bindestriche, nicht am Anfang oder Ende.')
    const version = field(data, 'version') || '1.0.0'
    if (!VERSION.test(version)) return invalid('Version bitte als drei Zahlen mit Punkt, zum Beispiel 1.0.0.')
    if (!field(data, 'displayName')) return invalid('Name im Katalog fehlt.')
    if (!field(data, 'description')) return invalid('Kurzbeschreibung fehlt.')
    if (!field(data, 'maintainer')) return invalid('Herausgeber fehlt.')

    const world = readWorld()
    if (intent === 'preview') {
        return played({ intent, status: 'ok', detail: 'Vorschau erstellt. So würde das Paket aussehen.', preview: preview(data, slug, version, publisher) }, 400)
    }
    if (intent === 'status') {
        const { bundle, catalog } = statusOf(findShare(world, slug, version))
        return played({ intent, status: hasDecline(bundle, catalog) ? 'declined' : 'ok', detail: statusLine(bundle, catalog), bundle, catalog })
    }
    const { world: next, result } = intent === 'bundle' ? submit(world, data, slug, version, publisher) : proposeEntry(world, slug, version)
    const answer = await played(result, 1200)
    writeWorld(next)
    return answer
}

export async function proposeSharedCatalogEntry(_targetKey: string, slug: string, version: string): Promise<ExportActionResult> {
    const { world, result } = proposeEntry(readWorld(), slug, version)
    const answer = await played(result, 1200)
    writeWorld(world)
    return answer
}

export async function inspectExportSource(datasetId: string): Promise<{ artifacts: InventoryArtifact[]; warnings: string[]; error?: string; demo?: DemoInventory; portalHref?: string }> {
    const dataset = playedDataset(datasetId)
    if (!dataset) return played({ artifacts: [], warnings: [], error: 'Ungültige Auswahl.' })
    return played({ artifacts: dataset.artifacts, warnings: dataset.warnings ?? [], demo: { sources: dataset.demo, simulatorUi: PLAYED_SIMULATOR }, portalHref: `${HERE}/datasets/${dataset.id}` }, 500)
}

export async function adjustDemoInSimulator(_datasetId: string, sourceId: string): Promise<{ href: string } | { error: string }> {
    return played({ href: `${PLAYED_SIMULATOR}?quelle=${encodeURIComponent(sourceId)}` })
}

const refOf = (proposal: PlayedProposal) => `!${proposal.iid}`

function closedSentence(closed: { ref: string; what: 'bundle' | 'catalog' }[], plan: DeletionPlan): string {
    const accepted = plan.kind === 'remove' || plan.accepted || plan.listed || plan.takenOut
    const forWhat = ({ ref, what }: (typeof closed)[number]) =>
        `${what === 'catalog' ? 'für den Katalog-Eintrag' : accepted ? 'zur Änderung am Paket' : 'für das Paket'} (${ref})`
    return closed.length === 1 ? `Der Vorschlag ${forWhat(closed[0])} ist zurückgezogen` : `Die Vorschläge ${closed.map(forWhat).join(' und ')} sind zurückgezogen`
}

/** What „Zurückziehen“ would do now, as the marketplace's rules decide it (lib/export/share-deletion.ts). */
function planOf(share: PlayedShare | undefined, scope: DeletionScope): { plan: DeletionPlan; alternative?: DeletionPlan; closes: number[]; removes: boolean } {
    const fingerprint = JSON.stringify(share?.proposals.map((proposal) => [proposal.iid, proposal.state]) ?? []) + scope
    const nothing = (reason: string) => ({ plan: { kind: 'none' as const, closes: [], reason, fingerprint }, closes: [], removes: false })
    if (!share) return nothing('Diese Version ist nicht über diesen Marktplatz geteilt.')
    const open = share.proposals.filter((proposal) => proposal.state === 'opened' && (proposal.kind === 'bundle' || proposal.kind === 'catalog'))
    const closes = open.map((proposal) => ({ what: proposal.kind as 'bundle' | 'catalog', ref: refOf(proposal), url: proposalUrl(proposal.iid) }))
    const byOther = share.proposals.find((proposal) => proposal.kind === 'bundle')?.proposedBy !== PERSON
    const named = { proposedBy: share.proposals.find((proposal) => proposal.kind === 'bundle')?.proposedBy, ...(byOther ? { byOther: true } : {}) }
    const withdrawOnly = (stays: Partial<DeletionPlan> = {}) => ({ plan: { kind: 'withdraw' as const, closes, ...stays, ...named, fingerprint }, closes: open.map((proposal) => proposal.iid), removes: false })
    const pendingRemoval = share.proposals.find((proposal) => proposal.kind === 'removal' && proposal.state === 'opened')
    if (pendingRemoval) return open.length ? withdrawOnly() : nothing(`Das Entfernen ist schon vorgeschlagen (${refOf(pendingRemoval)}) - jetzt entscheidet das Katalog-Team.`)
    const { bundle, catalog } = statusOf(share)
    if (bundle.state !== 'on-base') return open.length ? withdrawOnly() : nothing('Im Ablageort ist für diese Version nichts zu entfernen.')
    if (catalog.state === 'listed') {
        return open.length ? withdrawOnly({ listed: true }) : nothing(`Version ${share.version} steht im Katalog. Herausnehmen kann sie nur das Katalog-Team, als zurückgezogenen Eintrag - gelöscht wird im Katalog nichts.`)
    }
    if (catalog.state === 'withdrawn') {
        return open.length ? withdrawOnly({ takenOut: true }) : nothing(`Das Katalog-Team hat Version ${share.version} aus dem Katalog genommen, und offen ist dazu nichts mehr. Das Paket selbst bleibt angenommen.`)
    }
    const merged = share.proposals.find((proposal) => proposal.kind === 'bundle' && proposal.state === 'merged')!
    const removal = { folder: packageDir(PLAYED_TARGET, share.slug), previous: false, files: 7, mergedUrl: proposalUrl(merged.iid) }
    const choice = open.length > 0
    const removing = { kind: 'remove' as const, closes, ...(choice ? { scope: 'version' as const } : {}), removal, ...named, fingerprint }
    if (!choice) return { plan: removing, closes: [], removes: true }
    const keeping = { kind: 'withdraw' as const, closes, accepted: true, scope: 'proposal' as const, ...named, fingerprint }
    return scope === 'version'
        ? { plan: removing, alternative: keeping, closes: open.map((proposal) => proposal.iid), removes: true }
        : { plan: keeping, alternative: removing, closes: open.map((proposal) => proposal.iid), removes: false }
}

export async function planShareDeletion(_targetKey: string, slug: string, version: string): Promise<{ plan?: DeletionPlan; alternative?: DeletionPlan; error?: string }> {
    const { plan, alternative } = planOf(findShare(readWorld(), slug, version), 'proposal')
    return played({ plan, ...(alternative ? { alternative } : {}) }, 500)
}

export async function deleteShare(_targetKey: string, slug: string, version: string, fingerprint: string, scope: DeletionScope = 'proposal'): Promise<DeletionResult> {
    const world = readWorld()
    const { plan, alternative, closes, removes } = planOf(findShare(world, slug, version), scope)
    if (plan.fingerprint !== fingerprint) {
        return played({ status: 'changed', detail: 'Bei GitLab hat sich der Stand gerade geändert. Bitte noch einmal ansehen, was Zurückziehen jetzt bedeutet.', plan, ...(alternative ? { alternative } : {}) })
    }
    if (plan.kind === 'none') return played({ status: 'unchanged', detail: plan.reason ?? 'Nichts zurückzuziehen.' })
    const now = Date.now()
    let next = withdraw(world, closes, PERSON, now)
    let mrUrl: string | undefined
    if (removes) {
        const added = addProposal(next, slug, version, { kind: 'removal', state: 'opened', createdAt: new Date(now).toISOString(), proposedBy: PERSON })
        next = added.world
        mrUrl = proposalUrl(added.iid)
    }
    const closed = plan.closes.map(({ ref, what }) => ({ ref, what }))
    const stays = plan.listed ? 'Die Version bleibt im Katalog, wie sie ist.' : plan.accepted || plan.takenOut ? 'Das Paket selbst bleibt angenommen, im Katalog steht es nicht.' : undefined
    const proposed = `Entfernen vorgeschlagen: Vorschlag ${mergeRequestRef(mrUrl)} wartet auf das Katalog-Team.`
    const answer = await played<DeletionResult>({
        status: 'ok',
        detail: removes
            ? closed.length ? `${proposed} ${closedSentence(closed, plan)}.` : proposed
            : stays ? `${closedSentence(closed, plan)}. ${stays}` : `${closedSentence(closed, plan)}.`,
        ...(mrUrl ? { mrUrl } : { mrUrl: plan.closes.at(-1)?.url }),
    }, 1000)
    writeWorld(next)
    return answer
}
