import type { InventoryArtifact } from '@teilen/lib/export-actions'
import type { DatasetListing } from '@teilen/lib/export/portal-reader'
import type { DemoSource } from '@teilen/lib/export/simulations'
import type { ExportInstallation } from '@teilen/lib/export/sources'
import type { CatalogSummary } from '@teilen/lib/catalog/types'

// PLAYED: the portal of the invented Stadt Musterstadt, in the shapes the marketplace reads from the real one.

export const HERE = 'https://portal.musterstadt.example'
export const ELSEWHERE = 'https://portal.musterbach.example'

export interface PlayedDataset extends DatasetListing {
    artifacts: InventoryArtifact[]
    demo: DemoSource[]
    warnings?: string[]
    /** Installed from this catalogue entry. */
    installedFrom?: string
}

const structure = (name: string): InventoryArtifact => ({ type: 'structure', kind: 'Datenstruktur', name })
const source = (name: string): InventoryArtifact => ({ type: 'source', kind: 'Datenquelle', name })
const mapping = (name: string): InventoryArtifact => ({ type: 'mapping', kind: 'Mapping', name })
const pipeline = (name: string): InventoryArtifact => ({ type: 'pipeline', kind: 'Pipeline', name })
const sink = (name: string): InventoryArtifact => ({ type: 'sink', kind: 'Datensenke', name })

export const PLAYED_DATASETS: PlayedDataset[] = [
    {
        id: 'radverkehr',
        name: 'Radverkehrszählung Innenstadt',
        description: 'Zählstellen an sieben Knotenpunkten, stündlich aggregiert.',
        status: 'RELEASED',
        artifacts: [structure('BicycleCountReading'), structure('GeoPoint'), source('MQTT Zählstellen Innenstadt'), mapping('Zählwert zu Messung'), pipeline('Radverkehr Ingest'), sink('FROST Radverkehr')],
        demo: [{ id: 'src-zaehlstellen', name: 'MQTT Zählstellen Innenstadt', transport: 'mqtt', streams: [{ id: 'sim-zaehlstellen', label: 'Zählstellen Innenstadt (7 Sensoren)', matchedBy: 'origin' }] }],
    },
    {
        id: 'baumkataster',
        name: 'Baumkataster Musterstadt',
        description: 'Stadtbäume mit Standort, Art und Pflanzjahr.',
        status: 'RELEASED',
        installedFrom: 'urn:openurbanapps:usecase:baumkataster-starter',
        artifacts: [
            structure('TreeRecord'), source('Baumliste Grünflächenamt'), pipeline('Baumliste übernehmen'), sink('PostGIS Bäume'),
            { type: 'api', kind: 'API (OWS)', name: 'Baumkataster', group: 'map', standard: 'OWS' },
            { type: 'layer', kind: 'Kartenebene', name: 'Bäume', group: 'map', depth: 1, detail: 'zeigt Senke PostGIS Bäume' },
            { type: 'style', kind: 'Stil', name: 'Baumkronen', group: 'map', depth: 2 },
        ],
        demo: [{
            id: 'src-baumliste', name: 'Baumliste Grünflächenamt', transport: 'sql', streams: [],
            generated: { id: 'generated:src-baumliste', summary: '50 Bäume, einmal täglich neu' },
            sample: [{ art: 'Winterlinde', pflanzjahr: 1998, stadtteil: 'Altstadt' }, { art: 'Spitzahorn', pflanzjahr: 2012, stadtteil: 'Nord' }],
        }],
    },
    {
        id: 'luftqualitaet',
        name: 'Luftqualität Messstationen',
        description: 'Stickstoffdioxid und Feinstaub an vier Stationen.',
        status: 'RELEASED',
        artifacts: [structure('AirQualityReading'), source('Messstationen Umweltamt'), mapping('Messwert zu Beobachtung'), pipeline('Luftqualität Ingest'), sink('FROST Luftqualität')],
        demo: [{
            id: 'src-luft', name: 'Messstationen Umweltamt', transport: 'mqtt',
            streams: [{ id: 'sim-luft-no2', label: 'Stickstoffdioxid (4 Stationen)', matchedBy: 'origin' }, { id: 'sim-luft-pm10', label: 'Feinstaub PM10 (4 Stationen)', matchedBy: 'address' }],
        }],
    },
    {
        id: 'parken',
        name: 'Parkplatzbelegung (Test)',
        description: 'Freie Plätze in drei Parkhäusern.',
        status: 'DRAFT',
        artifacts: [source('Parkhaus-Schnittstelle'), sink('PostGIS Parken')],
        demo: [],
        warnings: ['Zur Datenquelle „Parkhaus-Schnittstelle“ gibt es keine Datenstruktur - das Paket hätte keine Beschreibung seiner Daten.'],
    },
    {
        id: 'test',
        name: 'test',
        description: '',
        status: 'DRAFT',
        artifacts: [],
        demo: [],
    },
    {
        id: 'spielplaetze',
        name: 'Spielplätze',
        description: 'Spielplätze mit Ausstattung und Altersgruppe.',
        status: 'RELEASED',
        artifacts: [structure('Playground'), source('Liste Grünflächenamt'), pipeline('Spielplätze übernehmen'), sink('PostGIS Spielplätze')],
        demo: [],
    },
    {
        id: 'laerm',
        name: 'Lärmmessung Hauptstraße',
        description: 'Schallpegel an zwei Messpunkten, minütlich.',
        status: 'RELEASED',
        artifacts: [structure('NoiseLevel'), source('MQTT Lärmsensoren'), mapping('Pegel zu Messung'), pipeline('Lärm Ingest'), sink('FROST Lärm')],
        demo: [{ id: 'src-laerm', name: 'MQTT Lärmsensoren', transport: 'mqtt', streams: [], problem: 'no-topic', portalHref: `${HERE}/datasources/src-laerm` }],
    },
    {
        id: 'abfall',
        name: 'Füllstand Abfallbehälter',
        description: 'Füllstände smarter Abfallbehälter im Stadtpark.',
        status: 'RELEASED',
        artifacts: [structure('WasteBinLevel'), source('MQTT Füllstandsensoren'), mapping('Füllstand zu Messung'), pipeline('Abfall Ingest'), sink('FROST Abfall')],
        demo: [{ id: 'src-abfall', name: 'MQTT Füllstandsensoren', transport: 'mqtt', streams: [{ id: 'sim-abfall', label: 'Stadtpark (12 Behälter)', matchedBy: 'origin' }] }],
    },
]

export function playedDataset(id: string): PlayedDataset | undefined {
    return PLAYED_DATASETS.find((dataset) => dataset.id === id)
}

export const PLAYED_INSTALLATIONS: ExportInstallation[] = PLAYED_DATASETS.map((dataset) => ({
    dataSetId: dataset.id,
    ...(dataset.installedFrom ? { packageId: dataset.installedFrom, packageVersion: '1.0.0' } : {}),
}))

/** The catalogue entry the Baumkataster was installed from: what the wizard may prefill. */
export const PLAYED_CATALOG: CatalogSummary[] = [
    {
        id: 'urn:openurbanapps:usecase:baumkataster-starter',
        displayName: 'Baumkataster Starterpaket',
        description: 'Ein kleines, wiederverwendbares Starterpaket für einen kommunalen Baumkataster-Datensatz.',
        version: '1.0.0',
        maintainer: 'Stadt Musterbach',
        maintainerOrg: 'musterbach',
        license: 'EUPL-1.2',
        keywords: ['bäume', 'grünflächen'],
        themes: ['umwelt-klima'],
    } as CatalogSummary,
]
