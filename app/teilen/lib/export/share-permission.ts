// PLAYED: Maria Krause may share; the marketplace asks the portal for the right.

/** `unknown`: the platform could not be asked, and the bot proposes nothing either. */
export type ShareRight = 'allowed' | 'refused' | 'unknown'

/** Like `shareRefusal`, without its remark about the preview, which the listing pages lack. */
export const LISTING_HIDDEN_BECAUSE: Record<Exclude<ShareRight, 'allowed'>, string> = {
    refused:
        'Was eingereicht ist, sehen nur Personen, die auf dieser Instanz Datenstrukturen anlegen und Datensätze bearbeiten dürfen, zum Beispiel Data Owner, Data Architect oder Data Steward.',
    unknown: 'Deine Berechtigung konnte nicht geprüft werden, weil das Portal-Backend nicht antwortet. Bitte lade die Seite später neu.',
}

export { proposerName } from '@teilen/lib/export/proposer'
