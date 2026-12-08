'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, Check, GitMerge, GitPullRequest, X } from 'lucide-react'

import { Button } from '@teilen/components/ui/button'
import { Notice } from '@teilen/components/ui/notice'
import { readWorld, useWorld, writeWorld } from '@teilen/lib/played/store'
import {
    findProposal, proposalUrl, rowOf, teamAccepts, teamDeclines, teamTakesOut,
    type Kind, type PlayedProposal, type PlayedShare,
} from '@teilen/lib/played/world'

// PLAYED: a stand-in for GitLab, where the catalogue team accepts or turns down what the marketplace proposed.

const TITLES: Record<Kind, string> = { bundle: 'Add use case', catalog: 'Add catalogue entry', removal: 'Remove use case', text: 'Update texts' }
const WHERE: Record<Kind, string> = { bundle: 'Paket-Ablage', catalog: 'Katalog', removal: 'Paket-Ablage', text: 'Katalog' }
const WHAT: Record<Kind, string> = { bundle: 'Paket', catalog: 'Katalog-Eintrag', removal: 'Entfernen des Pakets', text: 'Textänderung' }

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }) : '')

function StateBadge({ proposal }: { proposal: PlayedProposal }) {
    const [label, tone] =
        proposal.state === 'opened' ? ['Offen', 'bg-success/10 text-success'] : proposal.state === 'merged' ? ['Gemergt', 'bg-primary/10 text-primary'] : ['Geschlossen', 'bg-muted text-muted-foreground']
    return <span className={`rounded px-2 py-0.5 text-xs font-medium ${tone}`}>{label}</span>
}

function Frame({ children }: { children: React.ReactNode }) {
    return (
        <main className="min-h-screen bg-muted/40">
            <header className="border-b bg-card px-6 py-3 text-sm">
                <span className="font-semibold">GitLab</span> <span className="text-muted-foreground">- nachgestellt im Klickdummy</span>
            </header>
            <div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-8">{children}</div>
        </main>
    )
}

const back = (
    <Link href="/export" className="inline-flex items-center gap-1 self-start text-sm font-medium text-primary underline-offset-2 hover:underline">
        <ArrowLeft aria-hidden className="size-4" />
        Zurück zum Marktplatz
    </Link>
)

/** All played proposals, open ones first: where the catalogue team starts. */
export function PlayedProposalList() {
    const world = useWorld()
    if (!world) return <Frame>{null}</Frame>
    const all = world.shares.flatMap((share) => share.proposals.map((proposal) => ({ share, proposal })))
    all.sort((a, b) => Number(b.proposal.state === 'opened') - Number(a.proposal.state === 'opened') || b.proposal.createdAt.localeCompare(a.proposal.createdAt))
    return (
        <Frame>
            {back}
            <h1 className="text-2xl font-semibold">Merge Requests</h1>
            <ul className="flex flex-col divide-y rounded-xl border bg-card">
                {all.map(({ share, proposal }) => (
                    <li key={proposal.iid} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                        <Link href={proposalUrl(proposal.iid)} className="min-w-0 font-medium text-primary underline-offset-2 hover:underline">
                            {TITLES[proposal.kind]}: {share.steckbrief.displayName} {share.version}
                        </Link>
                        <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                            !{proposal.iid} · {WHERE[proposal.kind]} <StateBadge proposal={proposal} />
                        </span>
                    </li>
                ))}
            </ul>
        </Frame>
    )
}

function TeamPanel({ share, proposal }: { share: PlayedShare; proposal: PlayedProposal }) {
    const [reason, setReason] = useState('')
    const [done, setDone] = useState<string>()
    const listed = proposal.kind === 'catalog' && proposal.state === 'merged' && rowOf(share).catalog?.state === 'listed'
    const act = (change: () => void, message: string) => {
        change()
        setReason('')
        setDone(message)
    }
    const reasonField = (
        <label className="flex flex-col gap-1 text-sm">
            <span>Grund, als Kommentar im Vorschlag (freiwillig)</span>
            <textarea rows={3} value={reason} onChange={(event) => setReason(event.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </label>
    )
    return (
        <section className="flex flex-col gap-4 rounded-xl border-2 border-dashed border-primary/40 bg-card px-5 py-4">
            <h2 className="font-semibold">Als Katalog-Team</h2>
            {done && (
                <Notice tone="success" live title={done}>
                    Im Marktplatz zeigt „Aktualisieren“ oder „Stand prüfen“ den neuen Stand. <Link href="/export" className="font-medium text-primary underline-offset-2 hover:underline">Zum Marktplatz</Link>
                </Notice>
            )}
            {proposal.state === 'opened' && (
                <>
                    {reasonField}
                    <div className="flex flex-wrap gap-3">
                        <Button variant="primary" icon={GitMerge} onClick={() => act(() => writeWorld(teamAccepts(readWorld(), proposal.iid, Date.now())), `${WHAT[proposal.kind]} angenommen`)}>
                            Annehmen (Merge)
                        </Button>
                        <Button icon={X} onClick={() => act(() => writeWorld(teamDeclines(readWorld(), proposal.iid, reason, Date.now())), `${WHAT[proposal.kind]} nicht angenommen`)}>
                            Nicht annehmen (Close)
                        </Button>
                    </div>
                </>
            )}
            {listed && (
                <>
                    <p className="text-sm text-muted-foreground">Der Eintrag steht im Katalog. Das Katalog-Team kann ihn herausnehmen, als zurückgezogenen Eintrag.</p>
                    {reasonField}
                    <Button icon={X} className="self-start" onClick={() => act(() => writeWorld(teamTakesOut(readWorld(), share.slug, share.version, reason, Date.now())), 'Aus dem Katalog genommen')}>
                        Aus dem Katalog nehmen
                    </Button>
                </>
            )}
            {proposal.state !== 'opened' && !listed && !done && <p className="text-sm text-muted-foreground">Hier gibt es für das Katalog-Team nichts mehr zu tun.</p>}
        </section>
    )
}

export function PlayedProposalPage({ iid }: { iid: number }) {
    const current = useWorld()
    if (!current) return <Frame>{null}</Frame>
    const found = findProposal(current, iid)
    if (!found) {
        return (
            <Frame>
                {back}
                <Notice tone="neutral" title={`Vorschlag !${iid} gibt es hier nicht`}>Vielleicht wurden die Beispiele zurückgesetzt.</Notice>
            </Frame>
        )
    }
    const { share, proposal } = found
    return (
        <Frame>
            {back}
            <div className="flex flex-col gap-2">
                <p className="text-xs text-muted-foreground">
                    <Link href="/export/gitlab" className="underline-offset-2 hover:underline">{WHERE[proposal.kind]} › Merge Requests</Link> › !{proposal.iid}
                </p>
                <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold">
                    <GitPullRequest aria-hidden className="size-5 text-muted-foreground" />
                    {TITLES[proposal.kind]}: {share.steckbrief.displayName} {share.version}
                    <StateBadge proposal={proposal} />
                </h1>
            </div>
            <section className="flex flex-col gap-2 rounded-xl border bg-card px-5 py-4 text-sm">
                <p>Proposed by the Open Urban Apps marketplace on behalf of <strong>{proposal.proposedBy}</strong>, {when(proposal.createdAt)}.</p>
                {proposal.texts && (
                    <dl className="mt-2 grid gap-1 text-sm">
                        <dt className="font-medium">Name</dt><dd className="text-muted-foreground">{proposal.texts.displayName}</dd>
                        <dt className="font-medium">Kurzbeschreibung</dt><dd className="text-muted-foreground">{proposal.texts.description}</dd>
                    </dl>
                )}
                {proposal.state === 'merged' && <p className="flex items-center gap-1.5"><Check aria-hidden className="size-4" /> Gemergt vom Katalog-Team, {when(proposal.mergedAt)}.</p>}
                {proposal.state === 'closed' && proposal.withdrawnBy && <p>Withdrawn through the Open Urban Apps marketplace on behalf of <strong>{proposal.withdrawnBy}</strong>, {when(proposal.closedAt)}.</p>}
                {proposal.state === 'closed' && !proposal.withdrawnBy && (
                    <p>Geschlossen vom Katalog-Team, {when(proposal.closedAt)}.{proposal.reason ? ` Kommentar: „${proposal.reason}“` : ' Ohne Kommentar.'}</p>
                )}
            </section>
            <TeamPanel share={share} proposal={proposal} />
        </Frame>
    )
}
