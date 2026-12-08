import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

import { getRepoListOrganisations } from '@/lib/server/repo-list'
import { PlayedTextEdit } from '@teilen/components/played/played-text-edit'

type Query = Record<string, string | string[] | undefined>

const one = (value: string | string[] | undefined) => (typeof value === 'string' ? value : '')

/** „Texte ändern“: the form fills from the played world, in the browser. */
export default async function TextEditPage({ searchParams }: { searchParams: Promise<Query> }) {
    const query = await searchParams
    const organisations = await getRepoListOrganisations()
    return (
        <div className="flex flex-col gap-6">
            <Link href="/export/shared" className="inline-flex items-center gap-1 self-start text-sm font-medium text-primary underline-offset-2 hover:underline">
                <ArrowLeft aria-hidden className="size-4" />
                Zurück zu „Veröffentlicht“
            </Link>
            <PlayedTextEdit targetKey={one(query.target)} slug={one(query.slug)} version={one(query.version)} organisations={organisations} />
        </div>
    )
}
