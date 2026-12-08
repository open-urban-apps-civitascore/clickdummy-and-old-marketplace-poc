import Link from 'next/link'
import { PackagePlus } from 'lucide-react'

import { ShareProcess } from '@teilen/components/export/share-process'
import { ShareTabsBar } from '@teilen/components/export/share-tabs-nav'
import { buttonClass } from '@teilen/components/ui/button'
import { PageHeader } from '@teilen/components/ui/layout'
import { WIZARD_PATH } from '@teilen/lib/export/wizard-address'

/** As the marketplace's lists layout, with sharing set up and the right to share. */
export default function ShareListsLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-6">
            <PageHeader
                title="Teilen"
                lead="Was diese Instanz teilt"
                actions={
                    <Link href={WIZARD_PATH} className={`${buttonClass('primary')} h-10 px-4`}>
                        <PackagePlus aria-hidden className="size-4" />
                        Neues Paket teilen
                    </Link>
                }
            />
            <div className="flex flex-col gap-4">
                <ShareTabsBar enabled />
                <ShareProcess enabled />
            </div>
            {children}
        </div>
    )
}
