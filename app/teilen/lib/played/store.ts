import { useSyncExternalStore } from 'react'

import { emptyWorld, seedWorld, type World } from '@teilen/lib/played/world'

// PLAYED: the world lives in this browser's storage, so a reload, a second tab and the played GitLab page see the same.

const KEY = 'teilen-gespielt-v1'
/** The world beside the stored text it was read from: another tab may have written since. */
let cached: { raw: string; world: World } | undefined
const listeners = new Set<() => void>()

function load(): { raw: string; world: World } {
    try {
        const raw = window.localStorage.getItem(KEY)
        // The same object while the text is the same: `useWorld` needs a stable snapshot.
        if (raw) return cached?.raw === raw ? cached : { raw, world: JSON.parse(raw) as World }
    } catch {
        // Unreadable: start over below.
    }
    const world = seedWorld(Date.now())
    const raw = JSON.stringify(world)
    window.localStorage.setItem(KEY, raw)
    return { raw, world }
}

/** Asks the storage each time, so a reading shows what the played GitLab page did in another tab. */
export function readWorld(): World {
    if (typeof window === 'undefined') return seedWorld(Date.now())
    cached = load()
    return cached.world
}

export function writeWorld(next: World): void {
    const raw = JSON.stringify(next)
    cached = { raw, world: next }
    window.localStorage.setItem(KEY, raw)
    for (const listener of listeners) listener()
}

/** Back to the example shares. */
export function resetWorld(): void {
    writeWorld(seedWorld(Date.now()))
}

/** No shares at all: „Teilen“ as on a first visit. */
export function clearWorld(): void {
    writeWorld(emptyWorld())
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener)
    const fromOtherTab = (event: StorageEvent) => {
        if (event.key === KEY) listener()
    }
    window.addEventListener('storage', fromOtherTab)
    return () => {
        listeners.delete(listener)
        window.removeEventListener('storage', fromOtherTab)
    }
}

/** `null` on the server and in the first render, as storage is the browser's. */
export function useWorld(): World | null {
    return useSyncExternalStore(subscribe, readWorld, () => null)
}

/** Long enough to see what waits for GitLab. */
export const played = <T,>(value: T, ms = 700): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(value), ms))
