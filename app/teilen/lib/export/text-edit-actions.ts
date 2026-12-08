import { parseExportMetadata, parseKeywords } from '@teilen/lib/export/metadata'
import { textEditFillIn } from '@teilen/lib/export/new-version-fill'
import { textDraftOf, textReading } from '@teilen/lib/export/text-edit'
import { played, readWorld, writeWorld } from '@teilen/lib/played/store'
import { addProposal, PERSON, proposalUrl, withdraw } from '@teilen/lib/played/world'

// PLAYED: the marketplace's text-edit actions, same answers, worked out on the played world.

export interface TextEditResult {
    status: 'ok' | 'already-open' | 'unchanged' | 'invalid' | 'unconfigured' | 'forbidden' | 'error'
    detail: string
    mrUrl?: string
}

const text = (data: FormData, key: string) => {
    const value = data.get(key)
    return typeof value === 'string' ? value.trim() : ''
}

export async function proposeTextEdit(data: FormData): Promise<TextEditResult> {
    const world = readWorld()
    const [targetKey, slug, version] = [text(data, 'targetKey'), text(data, 'slug'), text(data, 'version')]
    const fill = textEditFillIn(world, targetKey, slug, version)
    if ('refusal' in fill) return played({ status: 'invalid', detail: fill.refusal })
    const displayName = text(data, 'displayName')
    if (!displayName) return played({ status: 'invalid', detail: 'Name im Katalog fehlt.' })
    const description = text(data, 'description')
    if (!description) return played({ status: 'invalid', detail: 'Kurzbeschreibung fehlt.' })
    const metadata = parseExportMetadata(text(data, 'catalogMetadata'))
    if (metadata.data === undefined) return played({ status: 'invalid', detail: metadata.error })
    if (data.get('basedOn') !== textReading(textDraftOf(fill.steckbrief))) {
        return played({ status: 'invalid', detail: 'Die Texte im Katalog haben sich geändert, seit du dieses Formular geöffnet hast. Bitte lade die Seite neu - sonst würdest du die neuen Texte überschreiben.' })
    }
    const keywords = parseKeywords(text(data, 'keywords')).join(', ')
    const share = world.shares.find((candidate) => candidate.slug === slug && candidate.version === version)!
    const open = share.proposals.find((proposal) => proposal.kind === 'text' && proposal.state === 'opened')
    if (open) {
        return played({ status: 'already-open', detail: `Für diese Version ist schon eine Textänderung in Prüfung (Vorschlag !${open.iid}). Zieh sie zurück, wenn du etwas anderes vorschlagen möchtest.`, mrUrl: proposalUrl(open.iid) })
    }
    const { steckbrief } = share
    if (steckbrief.displayName === displayName && steckbrief.description === description && steckbrief.keywords === keywords && JSON.stringify(steckbrief.metadata) === JSON.stringify(metadata.data)) {
        return played({ status: 'unchanged', detail: 'Der Katalog zeigt schon genau diese Texte.' })
    }
    const { world: next, iid } = addProposal(world, slug, version, {
        kind: 'text', state: 'opened', createdAt: new Date().toISOString(), proposedBy: PERSON,
        texts: { displayName, description, keywords, metadata: metadata.data },
    })
    const answer = await played<TextEditResult>({ status: 'ok', detail: `Textänderung vorgeschlagen (Vorschlag !${iid}). Bis das Katalog-Team sie annimmt, zeigt der Katalog den bisherigen Text.`, mrUrl: proposalUrl(iid) }, 1200)
    writeWorld(next)
    return answer
}

export async function withdrawTextEdit(data: FormData): Promise<TextEditResult> {
    const world = readWorld()
    const share = world.shares.find((candidate) => candidate.slug === text(data, 'slug') && candidate.version === text(data, 'version'))
    const open = share?.proposals.find((proposal) => proposal.kind === 'text' && proposal.state === 'opened')
    if (!open) return played({ status: 'unchanged', detail: 'Diese Textänderung ist nicht mehr offen.' })
    const answer = await played<TextEditResult>({ status: 'ok', detail: `Textänderung zurückgezogen (!${open.iid}). Der Katalog zeigt weiter den bisherigen Text.` }, 1000)
    writeWorld(withdraw(world, [open.iid], PERSON, Date.now()))
    return answer
}
