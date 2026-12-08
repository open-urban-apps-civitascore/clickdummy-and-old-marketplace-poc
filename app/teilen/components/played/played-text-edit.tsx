'use client'

import { useState } from 'react'

import { TextEditForm } from '@teilen/components/export/text-edit-form'
import { PageHeader } from '@teilen/components/ui/layout'
import { Notice } from '@teilen/components/ui/notice'
import type { Organisation } from '@teilen/lib/catalog/types'
import { textEditFillIn, type TextEditFill } from '@teilen/lib/export/new-version-fill'
import { useWorld } from '@teilen/lib/played/store'

/** The marketplace reads the fill on the server; the played world is in the browser, so it is read here, once. */
export function PlayedTextEdit({ targetKey, slug, version, organisations }: { targetKey: string; slug: string; version: string; organisations: Organisation[] }) {
    const world = useWorld()
    const [fill, setFill] = useState<TextEditFill>()
    if (world && !fill) setFill(textEditFillIn(world, targetKey, slug, version))

    return (
        <>
            <PageHeader
                title="Texte ändern"
                lead={!fill || 'refusal' in fill ? 'Korrigiere, was im Katalog über einen Anwendungsfall steht, ohne eine neue Version zu teilen.' : `„${fill.steckbrief.displayName}“, Version ${version}`}
            />
            {fill && ('refusal' in fill ? (
                <Notice tone="neutral">{fill.refusal}</Notice>
            ) : (
                <TextEditForm edit={{ targetKey, slug, version }} steckbrief={fill.steckbrief} organisations={organisations} />
            ))}
        </>
    )
}
