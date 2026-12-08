import { PlayedProposalPage } from '@teilen/components/played/played-gitlab'

/** PLAYED: one proposal, where the catalogue team accepts or turns it down. */
export default async function PlayedMergeRequestPage({ params }: { params: Promise<{ iid: string }> }) {
    const { iid } = await params
    return <PlayedProposalPage iid={Number(iid)} />
}
