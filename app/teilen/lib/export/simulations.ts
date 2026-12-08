// PLAYED: the marketplace's types only; the demo data comes from lib/played.


export interface DemoStream {
    id: string
    label: string
    /** 'origin': recorded by the install or the simulator; 'address': same topic or table. */
    matchedBy: 'origin' | 'address'
}

export interface DemoSource {
    id: string
    name: string
    transport: 'mqtt' | 'sql'
    /** The source's structure, for a link that starts a new stream from it. */
    structureUrn?: string
    streams: DemoStream[]
    /**
     * 'no-topic': an MQTT source that subscribes to nothing. A package derives
     * each stream's topic from the subscription, so its streams cannot travel -
     * known at once, instead of only when the package is built.
     */
    problem?: 'no-topic'
    /** Where the source is fixed in the portal; built on the server, which knows the portal's address. */
    portalHref?: string
    /** Drafted from the structure, for a source without streams; chosen like one. */
    generated?: GeneratedDemo
    /** Why there is no draft. */
    notGenerated?: string
    /** The first records of the draft, or of the first stream, where the simulator could render them. */
    sample?: Record<string, unknown>[]
}

export interface GeneratedDemo {
    /** `generated:<source id>`, chosen and unticked like a stream id. */
    id: string
    summary: string
}
