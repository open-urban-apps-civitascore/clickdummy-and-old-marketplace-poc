import { useSyncExternalStore } from 'react'

import { seedWorld, type World } from '@teilen/lib/played/world'

// PLAYED: the world lives in this browser's storage, so a reload, a second tab and the played GitLab page see the same.

const KEY = 'teilen-gespielt-v1'
let cached: World | undefined
const listeners = new Set<() => void>()

function load(): World {
    try {
        const raw = window.localStorage.getItem(KEY)
        if (raw) return JSON.parse(raw) as World
    } catch {
        // Unreadable: start over below.
    }
    const seeded = seedWorld(Date.now())
    window.localStorage.setItem(KEY, JSON.stringify(seeded))
    return seeded
}

export function readWorld(): World {
    if (typeof window === 'undefined') return seedWorld(Date.now())
    cached ??= load()
    return cached
}

export function writeWorld(next: World): void {
    cached = next
    window.localStorage.setItem(KEY, JSON.stringify(next))
    for (const listener of listeners) listener()
}

/** Back to the example shares. */
export function resetWorld(): void {
    writeWorld(seedWorld(Date.now()))
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener)
    const fromOtherTab = (event: StorageEvent) => {
        if (event.key !== KEY) return
        cached = undefined
        listener()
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
