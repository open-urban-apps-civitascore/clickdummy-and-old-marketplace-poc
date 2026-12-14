import { BundleError, type UseCaseBundle } from "@/lib/server/bundle";
import type { UseCase } from "@/types/use-cases";

/**
 * Mock bundle fixtures — the real CORE-IR content of the three artifact repos
 * (plus two invented ones for the Kreisbeschreibung project, at the end),
 * embedded so the mock install needs no network. A bundle with a pipeline
 * reaches AVAILABLE; without one the (mock) saga compensates back to READY,
 * like the live stack. Every use case with demo data has one.
 *
 * Keyed by `deploymentRef.url` because that is all `fetchBundle` receives. The
 * pinned `ref` is not part of the key: mock mode fetches nothing, so one
 * fixture per repo is the whole truth here.
 */

const TRAFFICCOUNTER_BUNDLE: UseCaseBundle = {
  dataset: {
    "id": "urn:core:platform:civitas:dataset:common:TrafficCounter-Musterhausen:1.0.0",
    "title": "TrafficCounter Musterhausen",
    "description": "Als Entwurf installierter Datensatz für die Verkehrszählung der Stadt Musterhausen.",
    "version": "1.0",
    "dataStructureRefs": [
      "urn:core:platform:civitas:datastructure:common:GeoPoint:1.0.0",
      "urn:core:platform:civitas:datastructure:mobility:TrafficCounterReading:1.0.0"
    ]
  },
  elements: [
    {
      "ref": "urn:core:platform:civitas:datastructure:common:GeoPoint:1.0.0",
      "schema": {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "$id": "urn:core:platform:civitas:datastructure:common:GeoPoint:1.0.0",
        "title": "GeoPoint",
        "type": "object",
        "required": [
          "lat",
          "lon"
        ],
        "properties": {
          "lat": {
            "type": "number"
          },
          "lon": {
            "type": "number"
          }
        }
      }
    },
    {
      "ref": "urn:core:platform:civitas:datastructure:mobility:TrafficCounterReading:1.0.0",
      "schema": {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "$id": "urn:core:platform:civitas:datastructure:mobility:TrafficCounterReading:1.0.0",
        "title": "TrafficCounterReading",
        "type": "object",
        "required": [
          "counterId",
          "timestamp",
          "vehicleCount",
          "location"
        ],
        "properties": {
          "counterId": {
            "type": "string",
            "description": "Kennung der Zählstelle."
          },
          "timestamp": {
            "type": "string",
            "format": "date-time",
            "description": "Zeitpunkt der Messung."
          },
          "vehicleCount": {
            "type": "integer",
            "minimum": 0,
            "description": "Anzahl gezählter Fahrzeuge im Messintervall."
          },
          "avgSpeedKmh": {
            "type": "number",
            "minimum": 0,
            "description": "Durchschnittsgeschwindigkeit in km/h, falls erfasst."
          },
          "direction": {
            "type": "string",
            "enum": [
              "inbound",
              "outbound"
            ],
            "description": "Fahrtrichtung relativ zur Zählstelle."
          },
          "deviceType": {
            "type": "string",
            "enum": [
              "dialog-display",
              "induction-loop",
              "radar"
            ],
            "description": "Art des Zählgeräts."
          },
          "location": {
            "$ref": "urn:core:platform:civitas:datastructure:common:GeoPoint:1.0.0"
          }
        }
      }
    }
  ],
  deploymentRef: {
    url: "https://gitlab.com/civitascore-openurbanapps/commune-musterhausen-trafficcounter",
    ref: "b95660bc21b90c67f13bae25ef8452c9a8293227",
    releaseTag: "v2.2.0",
    path: ".",
  },
  pipeline: {
    "edges": [
      {
        "id": "23307758-564a-418f-96e3-d040e3153490",
        "data": {
          "label": ""
        },
        "type": "smoothstep",
        "source": "d00c6065-7add-4bb7-bfa2-186631aff324",
        "target": "6508b640-daeb-4a33-a44a-66a20190f958"
      },
      {
        "id": "1ebcdc66-eade-47c2-aa29-292f0b47d2fd",
        "data": {
          "label": ""
        },
        "type": "smoothstep",
        "source": "6508b640-daeb-4a33-a44a-66a20190f958",
        "target": "4bc5c1fe-b6fa-4c9a-84da-500d4a35b75e"
      },
      {
        "id": "991def26-9653-4277-b7ae-d31fc95657cb",
        "data": {
          "label": ""
        },
        "type": "smoothstep",
        "source": "4bc5c1fe-b6fa-4c9a-84da-500d4a35b75e",
        "target": "7be58914-dec8-4a3f-97c9-fed8492f6b01"
      }
    ],
    "nodes": [
      {
        "id": "d00c6065-7add-4bb7-bfa2-186631aff324",
        "data": {
          "label": "Start",
          "nodeType": "start",
          "configured": true,
          "description": "Entry point of the pipeline. Execution begins here."
        },
        "type": "start",
        "dragging": false,
        "measured": {
          "width": 32,
          "height": 32
        },
        "position": {
          "x": 80,
          "y": 180
        },
        "selected": false
      },
      {
        "id": "6508b640-daeb-4a33-a44a-66a20190f958",
        "data": {
          "label": "DataSource",
          "entityId": null,
          "configured": true,
          "entityName": "TrafficCounter Musterhausen – Source",
          "entityType": "datasource",
          "entityMetadata": {
            "connector": "MQTT"
          }
        },
        "type": "dataSource",
        "dragging": false,
        "measured": {
          "width": 234,
          "height": 66
        },
        "position": {
          "x": 160,
          "y": 160
        },
        "selected": false
      },
      {
        "id": "4bc5c1fe-b6fa-4c9a-84da-500d4a35b75e",
        "data": {
          "label": "Sensor Data Storage",
          "version": "1.1",
          "entityId": null,
          "serverUrl": "",
          "configured": true,
          "entityType": "frost",
          "serverName": "Sensor Data Storage"
        },
        "type": "frost",
        "dragging": false,
        "measured": {
          "width": 185,
          "height": 56
        },
        "position": {
          "x": 480,
          "y": 160
        },
        "selected": false
      },
      {
        "id": "7be58914-dec8-4a3f-97c9-fed8492f6b01",
        "data": {
          "label": "End",
          "nodeType": "end",
          "configured": true,
          "description": "Exit point of the pipeline. Execution completes here."
        },
        "type": "end",
        "dragging": false,
        "measured": {
          "width": 32,
          "height": 32
        },
        "position": {
          "x": 780,
          "y": 160
        },
        "selected": true
      }
    ],
    "viewport": {
      "x": 0,
      "y": 0,
      "zoom": 1
    },
    "nodePositions": {
      "4bc5c1fe-b6fa-4c9a-84da-500d4a35b75e": {
        "x": 480,
        "y": 160
      },
      "6508b640-daeb-4a33-a44a-66a20190f958": {
        "x": 160,
        "y": 160
      },
      "7be58914-dec8-4a3f-97c9-fed8492f6b01": {
        "x": 780,
        "y": 160
      },
      "d00c6065-7add-4bb7-bfa2-186631aff324": {
        "x": 80,
        "y": 180
      }
    }
  },
};

const BAUMKATASTER_BUNDLE: UseCaseBundle = {
  dataset: {
    "id": "urn:core:platform:civitas:dataset:common:Baumkataster-Starter:1.0.0",
    "title": "Baumkataster Starter",
    "description": "Als Entwurf installierter Datensatz für einen kommunalen Baumkataster-Prototyp.",
    "version": "1.0",
    "dataStructureRefs": [
      "urn:core:platform:civitas:datastructure:demo:TreeRecord:1.0.0"
    ]
  },
  elements: [
    {
      "ref": "urn:core:platform:civitas:datastructure:demo:TreeRecord:1.0.0",
      "schema": {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "$id": "urn:core:platform:civitas:datastructure:demo:TreeRecord:1.0.0",
        "title": "TreeRecord",
        "type": "object",
        "required": [
          "treeId",
          "species",
          "location"
        ],
        "properties": {
          "treeId": {
            "type": "string",
            "description": "Lokale Kennung des Baums."
          },
          "species": {
            "type": "string",
            "description": "Baumart."
          },
          "plantedAt": {
            "type": "string",
            "format": "date",
            "description": "Pflanzdatum, falls bekannt."
          },
          "location": {
            "type": "object",
            "required": [
              "lat",
              "lon"
            ],
            "properties": {
              "lat": {
                "type": "number"
              },
              "lon": {
                "type": "number"
              }
            }
          }
        }
      }
    }
  ],
  deploymentRef: {
    url: "https://gitlab.com/civitascore-openurbanapps/commune-musterbach-kiez-baumkataster",
    ref: "2d7b7fd3f4e675bf85c321dd43699c4ed6fcc286",
    releaseTag: "v2.2.0",
    path: ".",
  },
};

const FEINSTAUB_BUNDLE: UseCaseBundle = {
  dataset: {
    "id": "urn:core:platform:civitas:dataset:common:Feinstaub-Musterhausen:1.0.0",
    "title": "Feinstaub Musterhausen",
    "description": "Feinstaub-Messwerte (PM2.5/PM10) der Stadt Musterhausen.",
    "version": "1.0",
    "dataStructureRefs": [
      "urn:core:platform:civitas:datastructure:common:GeoPoint:1.0.0",
      "urn:core:platform:civitas:datastructure:environment:AirQualityReading:1.0.0"
    ]
  },
  elements: [
    {
      "ref": "urn:core:platform:civitas:datastructure:common:GeoPoint:1.0.0",
      "schema": {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "$id": "urn:core:platform:civitas:datastructure:common:GeoPoint:1.0.0",
        "title": "GeoPoint",
        "type": "object",
        "required": [
          "lat",
          "lon"
        ],
        "properties": {
          "lat": {
            "type": "number"
          },
          "lon": {
            "type": "number"
          }
        }
      }
    },
    {
      "ref": "urn:core:platform:civitas:datastructure:environment:AirQualityReading:1.0.0",
      "schema": {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "$id": "urn:core:platform:civitas:datastructure:environment:AirQualityReading:1.0.0",
        "title": "AirQualityReading",
        "type": "object",
        "required": [
          "stationId",
          "timestamp",
          "location"
        ],
        "properties": {
          "stationId": {
            "type": "string",
            "description": "Kennung der Messstation."
          },
          "timestamp": {
            "type": "string",
            "format": "date-time",
            "description": "Zeitpunkt der Messung."
          },
          "pm25": {
            "type": "number",
            "minimum": 0,
            "description": "Feinstaub PM2.5 in µg/m³."
          },
          "pm10": {
            "type": "number",
            "minimum": 0,
            "description": "Feinstaub PM10 in µg/m³."
          },
          "location": {
            "$ref": "urn:core:platform:civitas:datastructure:common:GeoPoint:1.0.0"
          }
        }
      }
    }
  ],
  deploymentRef: {
    url: "https://gitlab.com/civitascore-openurbanapps/commune-musterhausen-feinstaub",
    ref: "5236fb9231f161cf770fb286e71140ac9d7f856e",
    releaseTag: "v2.2.0",
    path: ".",
  },
};

// Invented for the Kreisbeschreibung project: both share CriticalFacility,
// the fields every register in the BBK template asks for.
const CRITICAL_FACILITY_ELEMENT = {
  ref: "urn:core:platform:civitas:datastructure:safety:CriticalFacility:1.0.0",
  schema: {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "urn:core:platform:civitas:datastructure:safety:CriticalFacility:1.0.0",
    title: "CriticalFacility",
    type: "object",
    required: ["facilityId", "name", "kind", "location"],
    properties: {
      facilityId: { type: "string", description: "Kennung der Einrichtung im Kreis." },
      name: { type: "string" },
      kind: { type: "string", description: "Art der Einrichtung, z. B. Krankenhaus oder Schule." },
      location: {
        type: "object",
        required: ["lat", "lon"],
        properties: { lat: { type: "number" }, lon: { type: "number" } },
      },
      emergencyPower: {
        type: "object",
        properties: {
          available: { type: "boolean" },
          hours: { type: "number", description: "Wie lange die Notstromversorgung reicht." },
        },
      },
      contact24h: {
        type: "object",
        description: "Rund um die Uhr erreichbar.",
        properties: { phone: { type: "string" }, email: { type: "string" } },
      },
    },
  },
};

const KRANKENHAUS_BUNDLE: UseCaseBundle = {
  dataset: {
    id: "urn:core:platform:civitas:dataset:common:Krankenhauskapazitaeten-Musterland:1.0.0",
    title: "Krankenhauskapazitäten Musterland",
    description: "Als Entwurf installierter Datensatz für die täglichen Bettenmeldungen der Krankenhäuser.",
    version: "1.0",
    dataStructureRefs: [
      "urn:core:platform:civitas:datastructure:safety:CriticalFacility:1.0.0",
      "urn:core:platform:civitas:datastructure:health:HospitalCapacity:1.0.0",
    ],
  },
  elements: [
    CRITICAL_FACILITY_ELEMENT,
    {
      ref: "urn:core:platform:civitas:datastructure:health:HospitalCapacity:1.0.0",
      schema: {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        $id: "urn:core:platform:civitas:datastructure:health:HospitalCapacity:1.0.0",
        title: "HospitalCapacity",
        type: "object",
        required: ["facilityId", "reportedAt", "bedsTotal", "bedsFree"],
        properties: {
          facilityId: { type: "string" },
          reportedAt: { type: "string", format: "date-time" },
          bedsTotal: { type: "integer" },
          bedsFree: { type: "integer" },
          icuTotal: { type: "integer" },
          icuFree: { type: "integer" },
          burnBedsFree: { type: "integer" },
          helipad: { type: "boolean" },
        },
      },
    },
  ],
  // PLAYED: any wired graph lets the mock finish, and demo data needs a running pipeline.
  pipeline: TRAFFICCOUNTER_BUNDLE.pipeline,
  deploymentRef: {
    url: "https://gitlab.example/landkreis-musterland/kreisbeschreibung-krankenhaeuser",
    ref: "1ac2e6001387cb39948adb922742e0921b587f70",
    releaseTag: "v1.0.0",
    path: ".",
  },
};

const NOTUNTERKUENFTE_BUNDLE: UseCaseBundle = {
  dataset: {
    id: "urn:core:platform:civitas:dataset:common:Notunterkuenfte-Musterland:1.0.0",
    title: "Notunterkünfte Musterland",
    description: "Als Entwurf installierter Datensatz für die Notunterkünfte des Kreises.",
    version: "1.0",
    dataStructureRefs: [
      "urn:core:platform:civitas:datastructure:safety:CriticalFacility:1.0.0",
      "urn:core:platform:civitas:datastructure:safety:ShelterCapacity:1.0.0",
    ],
  },
  elements: [
    CRITICAL_FACILITY_ELEMENT,
    {
      ref: "urn:core:platform:civitas:datastructure:safety:ShelterCapacity:1.0.0",
      schema: {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        $id: "urn:core:platform:civitas:datastructure:safety:ShelterCapacity:1.0.0",
        title: "ShelterCapacity",
        type: "object",
        required: ["facilityId", "shelterKind", "places"],
        properties: {
          facilityId: { type: "string" },
          shelterKind: { type: "string", enum: ["schule", "versammlungsraum", "hotel", "sonstiges"] },
          places: { type: "integer" },
          placesFree: { type: "integer" },
          kitchen: { type: "boolean" },
          barrierFree: { type: "boolean" },
        },
      },
    },
  ],
  // PLAYED: any wired graph lets the mock finish, and demo data needs a running pipeline.
  pipeline: TRAFFICCOUNTER_BUNDLE.pipeline,
  deploymentRef: {
    url: "https://gitlab.example/landkreis-musterland/kreisbeschreibung-notunterkuenfte",
    ref: "4c3386387f04f1863ff6137afab15563cc4397a0",
    releaseTag: "v1.0.0",
    path: ".",
  },
};

export const mockBundlesByRepoUrl: Record<string, UseCaseBundle> = {
  [TRAFFICCOUNTER_BUNDLE.deploymentRef.url]: TRAFFICCOUNTER_BUNDLE,
  [BAUMKATASTER_BUNDLE.deploymentRef.url]: BAUMKATASTER_BUNDLE,
  [FEINSTAUB_BUNDLE.deploymentRef.url]: FEINSTAUB_BUNDLE,
  [KRANKENHAUS_BUNDLE.deploymentRef.url]: KRANKENHAUS_BUNDLE,
  [NOTUNTERKUENFTE_BUNDLE.deploymentRef.url]: NOTUNTERKUENFTE_BUNDLE,
};

/** Drop-in for `fetchUseCaseBundle` in mock mode — resolves from the fixtures above. */
export async function mockFetchBundle(
  deploymentRef: NonNullable<UseCase["deploymentRef"]>,
): Promise<UseCaseBundle> {
  const bundle = mockBundlesByRepoUrl[deploymentRef.url];
  if (!bundle) {
    throw new BundleError(`Mock mode has no bundle fixture for ${deploymentRef.url}`, 424);
  }
  return bundle;
}
