import { newVersionFillIn, type NewVersionFill } from '@teilen/lib/export/new-version-fill'
import { played, readWorld } from '@teilen/lib/played/store'

// PLAYED: the marketplace asks `/api/shares/fill`; here the played world answers.

export const FILL_REQUEST_FAILED = 'Die Anfrage an den Server ist fehlgeschlagen.'

/** A cancelled request rejects, as `fetch` does. */
export async function requestNewVersionFill(fill: { targetKey: string; slug: string; version: string }, signal?: AbortSignal): Promise<NewVersionFill> {
    const answer = await played(newVersionFillIn(readWorld(), fill.targetKey, fill.slug, fill.version), 500)
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    return answer
}
