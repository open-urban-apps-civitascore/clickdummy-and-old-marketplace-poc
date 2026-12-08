import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

import { getInstanceProfile } from '@/lib/instance-profile'
import { getRepoListOrganisations } from '@/lib/server/repo-list'
import { ExportPanel } from '@teilen/components/export/export-panel'
import { PageHeader } from '@teilen/components/ui/layout'
import { exportSources } from '@teilen/lib/export/sources'
import { PLAYED_CATALOG, PLAYED_DATASETS, PLAYED_INSTALLATIONS } from '@teilen/lib/played/datasets'
import { DRAFT_OWNER, PLAYED_TARGET } from '@teilen/lib/played/world'

/** „Neues Paket teilen“: the marketplace's wizard on a page of its own, each step an address of this page. */
export default async function NewSharePage() {
    const organisations = await getRepoListOrganisations()
    // The instance's own organisation presets „Herausgeber“; never the signed-in person.
    const own = organisations.find((organisation) => organisation.name === getInstanceProfile().tenantName)
    const datasets = PLAYED_DATASETS.map(({ id, name, description, status }) => ({ id, name, ...(description ? { description } : {}), ...(status ? { status } : {}) }))

    return (
        <div className="flex flex-col gap-6">
            <Link href="/export" className="inline-flex items-center gap-1 self-start text-sm font-medium text-primary underline-offset-2 hover:underline">
                <ArrowLeft aria-hidden className="size-4" />
                Zurück zu Teilen
            </Link>
            <PageHeader
                title="Neues Paket teilen"
                lead="Aus einem Datensatz dieser Instanz wird ein Paket. Nach zwei Prüfungen durch das Katalog-Team steht es im Katalog als Anwendungsfall. Die Daten selbst bleiben hier."
            />
            <ExportPanel
                sources={exportSources(datasets, PLAYED_INSTALLATIONS, PLAYED_CATALOG)}
                targets={[PLAYED_TARGET]}
                readiness="ready"
                mayShare
                catalogUrl="/export/gitlab"
                defaults={{ publisher: 'openurbanapps', maintainer: own?.name ?? '', maintainerOrg: own?.id ?? '' }}
                organisations={organisations}
                draftOwner={DRAFT_OWNER}
            />
        </div>
    )
}
