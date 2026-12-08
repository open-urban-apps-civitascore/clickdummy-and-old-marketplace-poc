import type { FilledSteckbrief } from '@teilen/lib/export/new-version'
import { HERE } from '@teilen/lib/played/datasets'
import { findShare, packageIdOf, PLAYED_TARGET, rowOf, type World } from '@teilen/lib/played/world'

// PLAYED: the marketplace reads these from GitLab on the server; here they come from the played world.

export interface NewVersionFill {
    status: 'ok' | 'missing' | 'invalid' | 'forbidden' | 'unconfigured' | 'error'
    detail?: string
    steckbrief?: FilledSteckbrief
    listedAs?: string
}

export type TextEditFill = { id: string; steckbrief: FilledSteckbrief } | { refusal: string }

export function newVersionFillIn(world: World, targetKey: string, slug: string, version: string): NewVersionFill {
    const share = findShare(world, slug, version)
    if (!share || targetKey !== PLAYED_TARGET.key) return { status: 'missing', detail: `Version ${version} von „${slug}“ ist nicht über diesen Marktplatz geteilt.` }
    const full = share.instance === HERE
    const { steckbrief } = share
    const listed = rowOf(share).catalog?.state === 'listed'
    return {
        status: 'ok',
        steckbrief: {
            ...steckbrief,
            metadata: full ? steckbrief.metadata : steckbrief.metadata.themes ? { themes: steckbrief.metadata.themes } : {},
            full,
            ...(!full ? { elsewhere: true } : {}),
            from: version,
            targetKey,
        },
        ...(listed ? { listedAs: packageIdOf(share) } : {}),
    }
}

export function textEditFillIn(world: World, targetKey: string, slug: string, version: string): TextEditFill {
    const { steckbrief, listedAs, detail } = newVersionFillIn(world, targetKey, slug, version)
    if (!steckbrief) return { refusal: detail ?? 'Die Angaben ließen sich nicht lesen.' }
    if (!listedAs) return { refusal: `Version ${version} von „${slug}“ steht gerade nicht im Katalog. Texte lassen sich nur bei einem Eintrag im Katalog ändern.` }
    if (!steckbrief.full) return { refusal: 'Dieses Paket wurde nicht von dieser Instanz geteilt. Seine Texte kann nur die Instanz ändern, die es geteilt hat - oder das Katalog-Team.' }
    return { id: listedAs, steckbrief }
}
