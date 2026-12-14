import { z } from "zod";

import {
  curationTierSchema,
  deprecationSchema,
  installPathSchema,
  transferabilitySchema,
} from "@/types/curation-tier";
import { implementationSchema } from "@/types/implementation";

// Legacy catalog vocabulary — still accepted on parse (the published index.json
// carries it) and normalized into the single trust vocabulary (curation tier +
// install path) by the `useCaseSchema` transform below.
const legacyMaturitySchema = z.enum(["verified", "operational", "prototype"]);
const legacyInstallabilitySchema = z.enum(["direct", "adaptation", "experimental"]);

const LEGACY_MATURITY_TO_TIER = {
  verified: "verified",
  operational: "community",
  prototype: "experimental",
} as const;

const LEGACY_INSTALLABILITY_TO_PATH = {
  direct: "portal",
  adaptation: "adaptation",
  // "experimental" graded the entry, not the path — the grade lives in the
  // curation tier now; the path stays the portal install.
  experimental: "portal",
} as const;

export const includedArtifactSchema = z.object({
  id: z.string(),
  title: z.string(),
  kind: z.enum(["dataset", "datastructure", "datasource", "pipeline"]),
  description: z.string().optional(),
  /**
   * What this artifact needs from the real world to work with productive data
   * — sensors, hardware, external services, existing registers. NOT part of the
   * bundle: the install creates the artifact, but it stays empty until these
   * exist. Shown on the detail page directly under the demo-data panel,
   * collected across all artifacts (`real-data-requirements.tsx`).
   */
  requires: z
    .array(
      z.object({
        label: z.string(),
        note: z.string().optional(),
      }),
    )
    .default([]),
});

// A reference to a CORE dataset (its URN), carried by a catalog use case — the
// platform-level identity of the use case's dataset, not an install target.
// NOTE: the catalog JSON key stays `modelForge` (see `useCaseSchema` below) for
// backward compatibility with published index.json data; the catalog schema is out
// of scope to change. Only this internal schema/type name is de-Model-Forge'd.
export const datasetReferenceSchema = z.object({
  datasetId: z.string(),
  note: z.string().optional(),
});

// The lifecycle state of a portal-backend dataset, projected onto the app:
// DRAFT → (stage) → READY → (release, async) → AVAILABLE. PROVISIONING is an
// app-level pseudo-state for "release accepted (202) / saga in flight" before the
// dataset reaches AVAILABLE.
export const datasetLifecycleStatusSchema = z.enum([
  "DRAFT",
  "READY",
  "PROVISIONING",
  "AVAILABLE",
]);

export const draftDatasetTemplateSchema = z.object({
  name: z.string(),
  description: z.string(),
  openDataAccess: z.boolean().default(false),
});

// A concrete building block a use case needs (mirrors the marketplace taxonomy:
// Add-on / Plugin / Connector). Backward compatible: a legacy bare-string entry
// is coerced to a generic connector block so existing catalog data still parses
// (the remote index is validated with `.parse()`, which throws on any mismatch).
export const requiredBuildingBlockSchema = z.union([
  z.object({
    kind: z.enum(["addon", "plugin", "connector"]),
    name: z.string(),
  }),
  z.string().transform((name) => ({ kind: "connector" as const, name })),
]);

// ── Listing metadata: trust, requirements, provided surfaces, roles ─────────
// All four blocks are OPTIONAL so catalog entries authored before they existed
// keep parsing unchanged. They answer the questions a commune asks before
// installing — who vouches for this, does it fit our instance, what do we get,
// who may operate it — and are currently rendered from fixture data only: no
// authoring or curation side fills them yet.

/**
 * Screenshots submitted with the listing (catalog data, delivered by the
 * commune on submission). Empty is a first-class state: the UI then shows an
 * honestly-labeled category illustration, never a fabricated screenshot.
 */
/** A page worth reading beside the entry: what it is called, where it is, and why. */
export const entryLinkSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
  description: z.string().optional(),
});

export type EntryLink = z.infer<typeof entryLinkSchema>;

export const useCaseImageSchema = z.object({
  url: z.string(),
  /**
   * Short description of this screenshot, e.g. "Wochenverlauf je Zählstelle".
   * Used as the image's alt text; not shown as visible text since 2026-10-03.
   */
  caption: z.string().optional(),
  /**
   * Per-image bullet points (Ewa, 2026-08-10). No longer shown or asked for
   * since 2026-10-03; kept so catalog rows that carry them still parse.
   */
  highlights: z.array(z.string()).default([]),
});

/**
 * Bundled sample data: the use case runs and shows something before any own
 * sensor exists. Optional — only listings that really ship demo data may
 * advertise it (nothing in the published catalog does yet, C7).
 */
export const demoDataSchema = z.object({
  /** What the sample data contains, e.g. "eine Woche Zähldaten von 3 Standorten". */
  contains: z.string().optional(),
  note: z.string().optional(),
});

const dataStepSchema = z.object({ title: z.string(), note: z.string().optional() });

/** „So funktioniert es“: the way of the data, and the data before and after it. */
export const howItWorksSchema = z
  .object({
    source: dataStepSchema,
    pipeline: dataStepSchema,
    storage: dataStepSchema,
    /** `from`: the name a value arrives under; absent when the pipeline adds it. */
    fields: z.array(z.object({ from: z.string().optional(), to: z.string() })).min(1),
    /** Rows as stored, one cell per field. */
    samples: z.array(z.array(z.string())).min(1),
  })
  .refine(({ fields, samples }) => samples.every((row) => row.length === fields.length), "every sample row needs one cell per field");

/** Who vouches for this listing — the facts an approval gate asks for. */
export const trustMetadataSchema = z.object({
  maintainer: z
    .object({
      name: z.string(),
      contactUrl: z.string().url().optional(),
    })
    .optional(),
  /**
   * Someone another organisation can actually contact. Optional by design:
   * naming a person is personal data, so it stays the publisher's choice. An
   * e-mail alone is enough.
   */
  contactPerson: z
    .object({
      name: z.string().optional(),
      role: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional(),
    })
    .optional(),
  /** Legacy: still parsed, but the page shows `adopters` instead. */
  productionReferences: z
    .array(
      z.object({
        municipality: z.string(),
        url: z.string().url().optional(),
        since: z.string().optional(),
      }),
    )
    .default([]),
  curatedBy: z.string().optional(),
  curatedAt: z.string().optional(),
  license: z.string().optional(),
});

/**
 * A Nachnutzende: an organisation (commune, utility, association) that took
 * this use case over. Self-reported, not install telemetry — a test install is
 * not a use. The publisher itself is not listed.
 */
export const adopterSchema = z.object({
  name: z.string(),
  /** Logo URL, only with consent; without one the page shows a monogram. */
  logo: z.string().optional(),
  /** A year or a date. */
  since: z.string().optional(),
  /** Trying it out, or in regular operation. */
  stage: z.enum(["pilot", "produktiv"]).optional(),
  /** A public page about their use of it. */
  url: z.string().url().optional(),
});

/**
 * What the use case exposes once it runs — the visible value, not the plumbing.
 * `urlTemplate` may contain `{datasetId}`, substituted with the portal-backend
 * dataset id of a concrete installation.
 */
export const providedSurfaceSchema = z.object({
  kind: z.enum(["api", "dashboard", "map", "download"]),
  label: z.string(),
  /** Declared API/serving standard, e.g. STA, WMS, WFS (ADR 039 vocabulary). */
  standard: z.string().optional(),
  urlTemplate: z.string().optional(),
  note: z.string().optional(),
});

/**
 * What a person — not an integrator — opens after the install: the dashboard,
 * the map, the app, the assistant. Distinct from `provides` on purpose:
 * `provides` lists interfaces (STA, WFS, an export), these list DESTINATIONS.
 * A citizen never opens a WFS endpoint; they open a map that happens to read one.
 *
 * Every entry names the add-on it needs, because that is the honest dependency:
 * a use case cannot conjure a dashboard, it can only declare that its data fits
 * one. `via` says which route or dataset the surface consumes, so the chain from
 * bundle → API → surface stays visible rather than magical.
 */
export const endUserSurfaceSchema = z.object({
  kind: z.enum(["superset", "masterportal", "grafana", "app", "chatbot"]),
  label: z.string(),
  /** One sentence on what a person does here — not what the tool is. */
  summary: z.string(),
  /** Add-on this surface needs; absent means it ships with the platform. */
  requiresAddon: z.string().optional(),
  /** Which interface it consumes, e.g. "OWS-Route /karte" — keeps the chain visible. */
  via: z.string().optional(),
  urlTemplate: z.string().optional(),
});

/**
 * Role *definitions* a bundle ships. Bindings (assignments to concrete groups)
 * are instance-specific and are created by the install wizard — verified against
 * the portal model on 2026-07-19: `Assignment` binds a concrete group FK, `Role`
 * is abstract.
 */
export const roleDefinitionSchema = z.object({
  key: z.string(),
  label: z.string(),
  description: z.string().optional(),
  permissions: z.array(z.string()).default([]),
});

/** What the use case needs from the target instance, so the fit can be checked. */
export const platformRequirementsSchema = z.object({
  coreVersions: z.array(z.string()).default([]),
  /** Platform components, e.g. FROST, POSTGIS, GEOSERVER, SUPERSET, NIFI. */
  components: z.array(z.string()).default([]),
  /** Connector types the data source needs, e.g. MQTT, SQL, HTTP. */
  connectors: z.array(z.string()).default([]),
});

/**
 * Where a catalog row's content lives — catalog format v3, "the pin IS the
 * commit". Shared by use cases and data structures, which carry the same pin.
 *
 * `ref` is a full 40-hex commit SHA and the only thing an install ever fetches.
 * v2 pinned a tag and resolved it at install time, so a tag moved upstream
 * silently changed what got installed; there is nothing left to resolve now.
 * `releaseTag` is the label people read — display and drift detection only,
 * never fetched, `null` when upstream has no release. `path` is the folder
 * inside the repo, for monorepos carrying several entries.
 */
export const deploymentRefSchema = z.object({
  url: z.string().url(),
  ref: z
    .string()
    .regex(
      /^[0-9a-f]{40}$/,
      "ref must be a full lowercase 40-hex commit SHA — a tag or branch can move, a commit cannot",
    ),
  releaseTag: z.string().nullable().default(null),
  path: z.string().default("."),
});

const useCaseObjectSchema = z.object({
  id: z.string().min(3),
  title: z.string().min(3),
  summary: z.string(),
  description: z.string(),
  publisher: z.string(),
  categories: z.array(z.string()).default([]),
  // The one graded badge (assigned by the curator) and the ungraded install
  // path. Optional on input: entries authored before the vocabulary existed
  // carry `maturity`/`installability` instead — the transform below fills in.
  curationTier: curationTierSchema.optional(),
  installPath: installPathSchema.optional(),
  /** How much another commune can take over; absent until someone assessed it. */
  transferability: transferabilitySchema.optional(),
  maturity: legacyMaturitySchema.optional(),
  installability: legacyInstallabilitySchema.optional(),
  // Deprecation overlay: visible with a warning + successor pointer (unlike
  // `revoked`, which hides the entry entirely).
  deprecated: deprecationSchema.optional(),
  compatibility: z.array(z.string()).min(1),
  requiredCapabilities: z.array(requiredBuildingBlockSchema).default([]),
  installQuestions: z.array(z.string()).default([]),
  includedArtifacts: z.array(includedArtifactSchema).default([]),
  // Catalog JSON key kept as `modelForge` for backward compatibility (see
  // `datasetReferenceSchema`); it is a reference to the use case's CORE dataset URN.
  modelForge: datasetReferenceSchema,
  // The git artifact repo the use case installs from (all-reference model — the
  // catalog only *references* content, never inlines it).
  //
  // Catalog format v3, "the pin IS the commit": `ref` is a full 40-hex commit
  // SHA and the only thing an install ever fetches. v2 pinned a tag and resolved
  // it at install time, which meant a moved tag silently changed what got
  // installed; there is nothing left to resolve, so nothing left to race.
  // `releaseTag` is the human-readable label the SHA was curated from — display
  // and drift detection only, never fetched, `null` when upstream has no
  // release. `path` supports monorepos carrying several entries.
  //
  // Optional, mirroring the marketplace's own contract: tombstoned rows keep
  // their historical pin unparsed, and local fixtures need no fetch at all.
  deploymentRef: deploymentRefSchema.optional(),
  revoked: z.boolean().optional(),
  revokedReason: z.string().optional(),

  // Optional demo-relevant metadata — see the block above.
  images: z.array(useCaseImageSchema).default([]),
  /** Shown under „Was dieser Anwendungsfall löst“. */
  links: z.array(entryLinkSchema).max(8).default([]),
  demoData: demoDataSchema.optional(),
  howItWorks: howItWorksSchema.optional(),
  trust: trustMetadataSchema.optional(),
  provides: z.array(providedSurfaceSchema).default([]),
  /** End-user destinations — rendered above `provides`, which stays the integrator's view. */
  endUserSurfaces: z.array(endUserSurfaceSchema).default([]),
  roles: z.array(roleDefinitionSchema).default([]),
  requirements: platformRequirementsSchema.optional(),
  /**
   * How this was realised in practice: who runs it, what it cost to build and
   * to keep running, what it changed. The questions a commune asks before it
   * decides — as opposed to everything above, which answers what the platform
   * needs to install it. See `types/implementation.ts`.
   */
  implementation: implementationSchema.optional(),
  /** Nachnutzende, see `adopterSchema`. */
  adopters: z.array(adopterSchema).default([]),
  /**
   * When the entry was taken into the catalog — a plain `YYYY-MM-DD`, not a
   * timestamp: the index is hand-authored and reviewed as a diff, and a human
   * writes a date. ISO dates also sort lexicographically, so "zuletzt
   * hinzugefügt" needs no date parsing. Absent means no date on record; such
   * an entry sorts last and shows nothing, rather than a fabricated default.
   */
  addedAt: z.iso.date().optional(),
  /** When the ENTRY last changed; meant to be stamped by the catalog CI on merge. */
  updatedAt: z.iso.date().optional(),
  /**
   * Last push to the use case's code repository — readable automatically for
   * open source. May be newer than the pinned commit that installs.
   */
  softwareUpdatedAt: z.iso.date().optional(),
});

// Normalizes the two legacy scales into the single trust vocabulary. An entry
// with neither field defaults to the safest reading: unreviewed (experimental)
// and portal-installable.
export const useCaseSchema = useCaseObjectSchema.transform(
  ({ maturity, installability, curationTier, installPath, ...rest }) => ({
    ...rest,
    curationTier:
      curationTier ?? (maturity ? LEGACY_MATURITY_TO_TIER[maturity] : "experimental"),
    installPath:
      installPath ??
      (installability ? LEGACY_INSTALLABILITY_TO_PATH[installability] : "portal"),
  }),
);

export const useCaseCatalogSchema = z.object({
  version: z.string(),
  updatedAt: z.string().datetime(),
  useCases: z.array(useCaseSchema),
});

// A lightweight, ordered trace of the portal-backend provisioning sequence,
// surfaced in the UI (replaces the old single-request Model Forge import trace).
// Each step is one REST call the install orchestrator made.
export const provisioningStepSchema = z.object({
  label: z.string(),
  method: z.string(),
  path: z.string(),
  status: z.number(),
});

export const provisioningTraceSchema = z.object({
  provisionedAt: z.string().datetime(),
  steps: z.array(provisioningStepSchema),
});

// Server-assigned ids of everything an install created on the portal-backend.
// Persisted so uninstall can run the verified bottom-up delete cascade
// (pipeline → datasink → dataset → datasource → datastructures) — references
// block deletion hard (400/409), so each id must be removed individually.
export const provisionedResourcesSchema = z.object({
  dataStructures: z.array(
    z.object({
      id: z.string(),
      versionId: z.string(),
      name: z.string(),
      version: z.string(),
    }),
  ),
  dataSourceId: z.string().optional(),
  dataSinkId: z.string().optional(),
  pipelineId: z.string().optional(),
});

export const installedUseCaseSchema = z.object({
  id: z.string(),
  useCaseId: z.string(),
  useCaseTitle: z.string(),
  installedAt: z.string().datetime(),
  status: datasetLifecycleStatusSchema,
  // Every install now goes through the CivitasCore portal-backend. The retired
  // Model Forge sources (`model-forge-created`, `model-forge-dataset-import`) are
  // gone; local install state is new, so there are no legacy records to parse.
  source: z.enum(["portal-backend"]),
  createdDataset: draftDatasetTemplateSchema.extend({
    status: datasetLifecycleStatusSchema,
  }),
  createdDataStructures: z.array(
    z.object({
      name: z.string(),
      version: z.string(),
    }),
  ),
  // The use case's CORE dataset reference (URN), carried for display/traceability.
  datasetRef: datasetReferenceSchema,
  // Answers the installer gave to the bundle's installQuestions (keyed by the
  // question text). Free text — never secrets (broker credentials go only into
  // the backend datasource configuration, per D3).
  installAnswers: z.record(z.string(), z.string()).optional(),
  /**
   * Which data-source fork the installer chose (D10). Persisted so the installed
   * view can mark a demo installation as such — "this runs on demo data" is a
   * statement the UI must be able to make honestly.
   */
  dataSourceMode: z.enum(["demo", "own", "later"]).optional(),
  /**
   * Role bindings created by the install wizard: role key → group name. The
   * bundle declares roles; the binding is instance-specific.
   */
  roleAssignments: z.record(z.string(), z.string()).optional(),
  provisioningTrace: provisioningTraceSchema.optional(),
  // Absent on records written before the delete-cascade support; uninstall then
  // falls back to removing only the dataset.
  provisionedResources: provisionedResourcesSchema.optional(),
});

export const installedUseCaseListSchema = z.array(installedUseCaseSchema);

export type UseCase = z.infer<typeof useCaseSchema>;
export type RequiredBuildingBlock = z.infer<typeof requiredBuildingBlockSchema>;
export type UseCaseCatalog = z.infer<typeof useCaseCatalogSchema>;
export type InstalledUseCase = z.infer<typeof installedUseCaseSchema>;
export type DatasetReference = z.infer<typeof datasetReferenceSchema>;
export type DatasetLifecycleStatus = z.infer<typeof datasetLifecycleStatusSchema>;
export type ProvisioningStep = z.infer<typeof provisioningStepSchema>;
export type ProvisioningTrace = z.infer<typeof provisioningTraceSchema>;
export type ProvisionedResources = z.infer<typeof provisionedResourcesSchema>;
export type TrustMetadata = z.infer<typeof trustMetadataSchema>;
export type Adopter = z.infer<typeof adopterSchema>;
export type UseCaseImage = z.infer<typeof useCaseImageSchema>;
export type HowItWorks = z.infer<typeof howItWorksSchema>;
export type DemoData = z.infer<typeof demoDataSchema>;
export type ProvidedSurface = z.infer<typeof providedSurfaceSchema>;
export type EndUserSurface = z.infer<typeof endUserSurfaceSchema>;
export type RoleDefinition = z.infer<typeof roleDefinitionSchema>;
export type PlatformRequirements = z.infer<typeof platformRequirementsSchema>;

export const END_USER_SURFACE_KIND_LABELS: Record<EndUserSurface["kind"], string> = {
  superset: "Dashboard",
  masterportal: "Kartenportal",
  grafana: "Monitoring",
  app: "Web-App",
  chatbot: "Assistent",
};

export const ADOPTER_STAGE_LABELS: Record<NonNullable<Adopter["stage"]>, string> = {
  pilot: "Pilot",
  produktiv: "Produktiv",
};

export const PROVIDED_SURFACE_KIND_LABELS: Record<ProvidedSurface["kind"], string> = {
  api: "API",
  dashboard: "Dashboard",
  map: "Karte",
  download: "Download",
};

// German labels for the dataset lifecycle status shown on an installation.
export const DATASET_LIFECYCLE_STATUS_LABELS: Record<DatasetLifecycleStatus, string> = {
  DRAFT: "Entwurf",
  READY: "Bereit",
  PROVISIONING: "Wird eingerichtet",
  AVAILABLE: "Verfügbar",
};

// Tier / install-path labels live in `types/curation-tier.ts` (the single
// source of the trust vocabulary, shared with add-ons and the curation view).

// Clean, fixed labels for the artifact type badges in the technical spec list.
// These are platform vocabulary (they mirror the URN <type> segment), so they
// stay in their canonical English form rather than being localized.
export const INCLUDED_ARTIFACT_KIND_LABELS: Record<
  z.infer<typeof includedArtifactSchema>["kind"],
  string
> = {
  dataset: "Dataset",
  datastructure: "Data Structure",
  datasource: "Data Source",
  pipeline: "Pipeline",
};
