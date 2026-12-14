import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { InProgress } from "@teilen/components/export/in-progress";
import { ListingRefreshView, rereadDue } from "@teilen/components/export/listing-refresh";
import { MetadataForm } from "@teilen/components/export/metadata-form";
import { nothingSharedYet, ShareProcessIntro } from "@teilen/components/export/share-process";
import { ShareSteps } from "@teilen/components/export/share-steps";
import { SharePageHead, ShareTabFrame } from "@teilen/components/export/share-tab-frame";
import { EmptyTab, TAB_LEADS } from "@teilen/components/export/share-tab-states";
import { ShareTrack } from "@teilen/components/export/share-track";
import { SubmittedShare } from "@teilen/components/export/submitted-share";
import { SteckbriefLayout } from "@teilen/components/export/steckbrief-layout";
import { PlayedNote } from "@teilen/components/played/played-note";
import { declinedProposal, declineOf } from "@teilen/lib/export/declines";
import { offeredDemo } from "@teilen/lib/export/demo-choice";
import { heldAfterReading, inProgressItems, placesOf, rowView } from "@teilen/lib/export/in-progress-items";
import { metadataDraft } from "@teilen/lib/export/metadata";
import { busyRefusal, stageNotice } from "@teilen/lib/export/new-version";
import { voluntaryParts } from "@teilen/lib/export/steckbrief-progress";
import { shareProgress } from "@teilen/lib/export/share-stages";
import { rowProgress, shareTabs } from "@teilen/lib/export/share-tabs";
import { HERE, PLAYED_DATASETS } from "@teilen/lib/played/datasets";
import { readWorld } from "@teilen/lib/played/store";
import { addProposal, emptyWorld, PERSON, rowsOf, seedWorld, teamAccepts, teamDeclines } from "@teilen/lib/played/world";

const NOW = Date.parse("2026-12-10T10:00:00Z");
const tabs = (world: ReturnType<typeof seedWorld>) => shareTabs(rowsOf(world), { instance: HERE, person: PERSON });
const noop = () => {};
const HERE_DATASETS = new Map(PLAYED_DATASETS.map((dataset) => [dataset.id, dataset.name]));
/** „In Arbeit“ as the page draws it, for what GitLab answered. */
const list = (props: Partial<Parameters<typeof InProgress>[0]> = {}) =>
  renderToStaticMarkup(createElement(InProgress, { drafts: [], rows: [], loaded: 1, onReload: noop, onDiscard: noop, ...props }));
/** The example shares after the team said no to the catalogue entry of „Luftqualität“. */
const entryRefused = () => {
  const proposed = addProposal(seedWorld(NOW), "luftqualitaet", "1.0.0", { kind: "catalog", state: "opened", createdAt: new Date(NOW).toISOString(), proposedBy: PERSON });
  return rowsOf(teamDeclines(proposed.world, proposed.iid, "Bitte die Beschreibung kürzen.", NOW));
};

describe("Teilen, played", () => {
  it("shows every voluntary part open, each line of the list leading to one", () => {
    const value = metadataDraft({ themes: ["umwelt-klima"] });
    const parts = voluntaryParts(value, "", false);
    const form = createElement(MetadataForm, { value, onChange: () => {}, keywords: "", onKeywordsChange: () => {}, parts, later: true });
    const html = renderToStaticMarkup(createElement(SteckbriefLayout, { parts } as Parameters<typeof SteckbriefLayout>[0], form));
    for (const part of parts) {
      assert.match(html, new RegExp(`<section id="${part.id}"`));
      assert.ok(html.includes(`>${part.title.replace("&", "&amp;")}</h3>`), part.title);
    }
    assert.match(html, /1 von 2 ausgefüllt/);
    assert.doesNotMatch(html, /inert|lucide-circle |Bilder|HTTPS/);
  });

  it("drafts demo data only on request", () => {
    const trees = PLAYED_DATASETS.find((dataset) => dataset.id === "baumkataster")!;
    assert.deepEqual(offeredDemo(trees.demo, new Set()), []);
    assert.deepEqual(offeredDemo(trees.demo, new Set(["generated:src-baumliste"])), ["generated:src-baumliste"]);
  });

  it("moves a share to „Veröffentlicht“ once the team accepts its entry", () => {
    const world = seedWorld(NOW);
    const slugs = (list: { slug: string }[]) => list.map((row) => row.slug);
    assert.ok(!JSON.stringify(tabs(world).published).includes('"luftqualitaet"'));
    const proposed = addProposal(world, "luftqualitaet", "1.0.0", { kind: "catalog", state: "opened", createdAt: new Date(NOW).toISOString(), proposedBy: PERSON });
    const after = rowsOf(teamAccepts(proposed.world, proposed.iid, NOW));
    assert.ok(slugs(after).includes("luftqualitaet"));
    assert.ok(JSON.stringify(shareTabs(after, { instance: HERE, person: PERSON }).published).includes('"luftqualitaet"'));
  });
});

describe("Teilen, three stages", () => {
  const here = new Map(PLAYED_DATASETS.map((dataset) => [dataset.id, dataset.name]));
  const inProgress = shareTabs(rowsOf(seedWorld(NOW)), { instance: HERE, person: PERSON, now: NOW }).inProgress;
  const items = inProgressItems([], here, inProgress);
  const row = (slug: string) => rowView(items.find((item) => item.kind === "shared" && item.row.slug === slug)!, here);

  it("draws three stages on a row", () => {
    assert.deepEqual(row("baumkataster").track, [
      { label: "Eingereicht", mark: "done" },
      { label: "In Prüfung", mark: "waiting" },
      { label: "Im Katalog", mark: "later" },
    ]);
    assert.match(row("baumkataster").status.text, /^Paket in Prüfung - wartet auf das Katalog-Team/);
  });

  it("asks for the catalogue entry at „In Prüfung“ and says what it is for", () => {
    const view = row("luftqualitaet");
    assert.deepEqual(view.track?.[1], { label: "In Prüfung", mark: "yours" });
    assert.equal(view.status.text, "Paket angenommen - damit andere es finden, fehlt noch der Katalog-Eintrag · du bist dran: Katalog-Eintrag vorschlagen");
    assert.equal(view.main?.kind, "propose-entry");
  });

  it("tells the wait for the entry apart from the wait for the package", () => {
    const view = row("abfallbehaelter");
    assert.deepEqual(view.track?.[1], { label: "In Prüfung", mark: "waiting" });
    assert.match(view.status.text, /^Katalog-Eintrag in Prüfung - wartet auf das Katalog-Team/);
  });

  it("marks a no at „In Prüfung“", () => {
    const view = row("spielplaetze");
    assert.deepEqual(view.track?.map((step) => step.mark), ["done", "problem", "later"]);
    assert.match(view.status.text, /^Paket nicht angenommen am \d/);
  });

  it("calls the first stage „Einreichen“ until the share is handed in", () => {
    const draft = { datasetId: "laerm", datasetName: "Lärmmessung", savedAt: new Date(NOW).toISOString(), step: 2 as const, basics: {}, metadata: metadataDraft(), targetKey: "musterstadt", demoExcluded: [] };
    const [started] = inProgressItems([draft], here, []);
    assert.deepEqual(rowView(started, here).track, [
      { label: "Einreichen", mark: "yours" },
      { label: "In Prüfung", mark: "later" },
      { label: "Im Katalog", mark: "later" },
    ]);
  });

  it("counts no steps in a row's status", () => {
    for (const item of items) assert.doesNotMatch(rowView(item, here).status.text, /von \d|Paket-Prüfung|Eintrags-Prüfung/);
  });

  it("lays the progress line out in three columns", () => {
    const html = renderToStaticMarkup(createElement(ShareTrack, { steps: row("baumkataster").track! }));
    assert.equal(html.match(/data-mark=/g)?.length, 3);
    assert.match(html, /grid-cols-3/);
  });

  it("explains sharing in three open steps, the catalogue entry inside the second", () => {
    const html = renderToStaticMarkup(createElement(ShareProcessIntro));
    assert.match(html, /<h2[^>]*>Noch nichts geteilt - so läuft es ab<\/h2>/);
    assert.deepEqual([...html.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map((step) => step[1]), ["Einreichen", "In Prüfung", "Im Katalog"]);
    assert.match(html, /schlägst du mit einem Klick den Katalog-Eintrag vor/);
    assert.doesNotMatch(html, /zwei Teile|Eintrags-Prüfung/);
    // Nothing to fold open: the steps are the page.
    assert.doesNotMatch(html, /aria-expanded|inert/);
    assert.match(html, /<a[^>]*href="\/export\/new"[^>]*>Neu teilen<\/a>/);
  });
});

describe("Teilen, the first visit", () => {
  const seeded = rowsOf(seedWorld(NOW));
  const read = (rows: ReturnType<typeof rowsOf>, drafts = 0) => ({ draftsReady: true, rows, tabs: shareTabs(rows, { instance: HERE, person: PERSON, drafts, now: NOW }) });
  const only = (slug: string) => seeded.filter((row) => row.slug === slug);

  it("knows a first visit by nothing started, in progress, published or ended", () => {
    assert.equal(nothingSharedYet(read([])), true);
    assert.equal(nothingSharedYet(read([], 1)), false);
    assert.equal(nothingSharedYet(read(only("baumkataster"))), false);
    assert.equal(nothingSharedYet(read(only("radverkehr"))), false);
    assert.equal(nothingSharedYet(read(only("laermmessung"))), false);
  });

  it("claims no first visit while GitLab is unread or failed", () => {
    assert.equal(nothingSharedYet({ ...read([]), rows: null }), false);
    assert.equal(nothingSharedYet({ ...read([]), error: "503" }), false);
    assert.equal(nothingSharedYet({ ...read([]), draftsReady: false }), false);
  });

  it("puts the steps in place of the empty list on a first visit", () => {
    const html = list({ nothingShared: true });
    assert.match(html, /Noch nichts geteilt - so läuft es ab/);
    assert.doesNotMatch(html, /Gerade ist nichts in Arbeit/);
  });

  it("says only that nothing is in progress once something was shared", () => {
    const html = list();
    assert.match(html, /Gerade ist nichts in Arbeit\./);
    assert.doesNotMatch(html, /so läuft es ab/);
  });
});

describe("the played world", () => {
  /** A browser tab's storage, which another tab may write to. */
  const inBrowser = (run: (kept: Map<string, string>) => void) => {
    const kept = new Map<string, string>();
    Object.assign(globalThis, { window: { localStorage: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) } } });
    try {
      run(kept);
    } finally {
      Reflect.deleteProperty(globalThis, "window");
    }
  };
  const packageState = () => readWorld().shares.find((share) => share.slug === "baumkataster")!.proposals[0].state;

  it("reads in one tab what another tab wrote", () => {
    inBrowser((kept) => {
      assert.equal(packageState(), "opened");
      const [key] = [...kept.keys()];
      kept.set(key, JSON.stringify(teamAccepts(readWorld(), 41, NOW)));
      assert.equal(packageState(), "merged");
    });
  });

  it("hands out the same world while nothing was written", () => {
    inBrowser(() => assert.equal(readWorld(), readWorld()));
  });

  it("can start without examples, which is a first visit", () => {
    const rows = rowsOf(emptyWorld());
    assert.deepEqual(rows, []);
    assert.equal(nothingSharedYet({ draftsReady: true, rows, tabs: shareTabs(rows, { instance: HERE, person: PERSON, now: NOW }) }), true);
  });

  it("numbers the first proposal without examples as the examples begin", () => {
    assert.equal(emptyWorld().nextIid, Math.min(...seedWorld(NOW).shares.flatMap((share) => share.proposals.map((proposal) => proposal.iid))));
  });

  it("offers the start without examples beside the way back to them", () => {
    const html = renderToStaticMarkup(createElement(PlayedNote));
    assert.match(html, /Ohne Beispiele starten<\/button>/);
    assert.match(html, /Beispiele zurücksetzen<\/button>/);
  });
});

describe("Teilen, the head of the lists", () => {
  const inProgress = shareTabs(rowsOf(seedWorld(NOW)), { instance: HERE, person: PERSON, now: NOW }).inProgress;
  const frame = (tab: Parameters<typeof ShareTabFrame>[0]["tab"]) => renderToStaticMarkup(createElement(ShareTabFrame, { tab } as Parameters<typeof ShareTabFrame>[0], createElement("div", null, "Liste")));

  it("says under the title what is shared, and starts a share with „Neu teilen“", () => {
    const html = renderToStaticMarkup(createElement(SharePageHead));
    assert.match(html, /<h1[^>]*>Teilen<\/h1>/);
    assert.match(html, /Geteilt wird der Aufbau, nie die Daten\./);
    assert.match(html, /<a[^>]*href="\/export\/new"[^>]*>.*Neu teilen<\/a>/);
    assert.doesNotMatch(html, /Was diese Instanz teilt|Neues Paket teilen/);
  });

  it("puts no lead between the tabs and the list of „In Arbeit“", () => {
    assert.doesNotMatch(frame("in-progress"), /<p[ >]/);
  });

  it("keeps the one line of the other two tabs", () => {
    assert.match(frame("published"), /<p[^>]*>Was aus dieser Instanz im Katalog steht\./);
    assert.match(frame("ended"), /<p[^>]*>Was zurückgezogen/);
  });

  it("lets the group headings stand without a line about the screen", () => {
    const html = list({ rows: inProgress });
    assert.match(html, /Du bist dran/);
    assert.match(html, /Wartet auf andere/);
    assert.doesNotMatch(html, /Hier liegt der nächste Schritt|Hier ist gerade jemand anderes dran|[Ii]n jeder Zeile steht/);
  });

  it("offers „Neu teilen“ on an empty tab", () => {
    const html = renderToStaticMarkup(createElement(EmptyTab, { tab: "published" }));
    assert.match(html, />Neu teilen<\/a>/);
    assert.doesNotMatch(html, /Neues Paket teilen/);
  });

  it("shows the time of the reading and a quiet way to read again", () => {
    const html = renderToStaticMarkup(createElement(ListingRefreshView, { readAt: Date.parse("2026-12-10T19:26:00Z"), pending: false, onReload: noop }));
    assert.match(html, /Stand 20:26/);
    assert.doesNotMatch(html, /Stand von/);
    assert.match(html, /Aktualisieren<\/button>/);
    // Quiet: neither the outlined nor the filled button.
    assert.doesNotMatch(html.match(/<button[^>]*>/)?.[0] ?? "", /\bborder\b|bg-primary/);
  });
});

describe("Teilen, reading again on the way back", () => {
  const read = Date.parse("2026-12-10T19:26:00Z");

  it("reads again once the last reading is some seconds old", () => {
    assert.equal(rereadDue({ readAt: read, pending: false, now: read + 6_000 }), true);
  });

  it("leaves a fresh reading alone", () => {
    assert.equal(rereadDue({ readAt: read, pending: false, now: read + 2_000 }), false);
  });

  it("asks once, not for every sign of the return", () => {
    assert.equal(rereadDue({ readAt: read, askedAt: read + 60_000, pending: false, now: read + 60_100 }), false);
  });

  it("waits while a reading is under way", () => {
    assert.equal(rereadDue({ readAt: read, pending: true, now: read + 60_000 }), false);
  });

  it("tries again after a reading that failed", () => {
    assert.equal(rereadDue({ pending: false, now: read }), true);
  });

  // While the keyboard focus is in the list, each row stays in the group it was seen in.
  const held = placesOf(inProgressItems([], HERE_DATASETS, shareTabs(rowsOf(seedWorld(NOW)), { instance: HERE, person: PERSON, now: NOW }).inProgress));

  it("keeps the rows in place through a reading the list asked for itself", () => {
    assert.equal(heldAfterReading(held, true), held);
  });

  it("lets every row take its true place after a reading the page asked for", () => {
    assert.equal(heldAfterReading(held, false), null);
  });

  it("no longer sends whoever plays the team to the button", () => {
    const html = renderToStaticMarkup(createElement(PlayedNote));
    assert.match(html, /Zurück hier liest die Seite den Stand neu\./);
    assert.doesNotMatch(html, /Aktualisieren/);
  });
});

describe("Teilen, a no in the list", () => {
  const views = (rows: ReturnType<typeof rowsOf>) => {
    const tabbed = shareTabs(rows, { instance: HERE, person: PERSON, now: NOW }).inProgress;
    const items = inProgressItems([], HERE_DATASETS, tabbed);
    return {
      tabbed,
      of: (slug: string) => {
        const item = items.find((one) => one.kind === "shared" && one.row.slug === slug);
        return item ? rowView(item, HERE_DATASETS) : undefined;
      },
    };
  };
  const STAYS = (day: string) => `Bleibt bis ${day} in dieser Liste und dauerhaft unter „Beendet“.`;

  it("keeps a share in „In Arbeit“ after a no to its catalogue entry", () => {
    assert.match(views(entryRefused()).of("luftqualitaet")?.status.text ?? "", /^Katalog-Eintrag nicht angenommen am 10\.12\. · du bist dran/);
  });

  it("tells on a refused package until when it stays in the list", () => {
    assert.equal(views(rowsOf(seedWorld(NOW))).of("spielplaetze")?.stays, STAYS("06.01."));
  });

  it("tells the same on a refused catalogue entry", () => {
    assert.equal(views(entryRefused()).of("luftqualitaet")?.stays, STAYS("09.01."));
  });

  it("names no day once the days are over", () => {
    const late = views(rowsOf(seedWorld(NOW))).tabbed.map((tabbed) => (tabbed.declined ? { ...tabbed, declined: { ...tabbed.declined, current: false } } : tabbed));
    const item = inProgressItems([], HERE_DATASETS, late).find((one) => one.kind === "shared" && one.row.slug === "spielplaetze")!;
    assert.equal(rowView(item, HERE_DATASETS).stays, undefined);
  });

  it("prints it on the row, under the team's reason", () => {
    const html = list({ rows: views(rowsOf(seedWorld(NOW))).tabbed });
    const reason = html.indexOf("Im Paket fehlt die Datenstruktur");
    const stays = html.indexOf(STAYS("06.01."));
    assert.ok(reason >= 0 && stays > reason, `${reason}, ${stays}`);
  });
});

describe("„So geht es weiter“ in three stages", () => {
  /** The panel as the wizard shows it: for a share of the played world, or before the hand-in. */
  const panel = (slug?: string) => {
    const shared = slug ? rowsOf(seedWorld(NOW)).find((one) => one.slug === slug)! : undefined;
    // The played world keeps a no to the package on its proposal only.
    const refused = declinedProposal(shared?.proposals ?? [], "bundle");
    return renderToStaticMarkup(
      createElement(ShareSteps, {
        person: PERSON,
        progress: shared ? rowProgress(shared) : shareProgress({ version: "1.0.0" }),
        busy: false,
        canCheck: true,
        bundleMrUrl: shared?.bundleMr.url,
        catalogMrUrl: shared?.catalog?.mrUrl,
        version: shared?.version ?? "1.0.0",
        declines: { review: refused ? declineOf(refused) : undefined, listing: shared?.catalog?.state === "declined" ? shared.catalog.declined : undefined },
        onPropose: noop,
        onCheck: noop,
        onCatalog: noop,
      }),
    );
  };
  const count = (html: string, part: string) => html.split(part).length - 1;
  /** `<li>` only: an icon's `<line>` starts alike. */
  const stages = (html: string) => html.match(/<li[ >]/g)?.length;
  const inOrder = (html: string, ...titles: string[]) => {
    const places = titles.map((title) => html.indexOf(`>${title}</p>`));
    assert.ok(places.every((place, index) => place >= 0 && (index === 0 || place > places[index - 1])), `${titles.join(" · ")}: ${places.join(", ")}`);
  };

  it("shows three stages before the hand-in, the button at the first", () => {
    const html = panel();
    assert.equal(stages(html), 3);
    inOrder(html, "Einreichen", "In Prüfung", "Im Katalog");
    assert.match(html, /Zur Prüfung einreichen/);
    assert.doesNotMatch(html, /Vier Schritte|Katalog-Eintrag vorschlagen|Schritt \d/);
  });

  it("asks for the catalogue entry inside „In Prüfung“ and says what it is for", () => {
    const html = panel("luftqualitaet");
    assert.equal(stages(html), 3);
    inOrder(html, "Eingereicht", "In Prüfung", "Im Katalog");
    assert.equal(count(html, 'aria-current="step"'), 1);
    assert.match(html, /Das Paket ist angenommen\. Damit andere es finden, fehlt noch der Katalog-Eintrag\./);
    assert.match(html, /Katalog-Eintrag vorschlagen<\/button>/);
    assert.match(html, /Paket-Vorschlag !42 ansehen/);
  });

  it("names both proposals and what the team reads once the entry is in review", () => {
    const html = panel("abfallbehaelter");
    assert.equal(stages(html), 3);
    assert.match(html, /Paket-Vorschlag !43 ansehen/);
    assert.match(html, /Eintrags-Vorschlag !44 ansehen/);
    assert.match(html, /Wartet auf das Katalog-Team - es prüft den Katalog-Eintrag/);
  });

  it("tells a no with its reason at „In Prüfung“", () => {
    const html = panel("spielplaetze");
    assert.equal(stages(html), 3);
    assert.equal(count(html, 'data-mark="declined"'), 1);
    assert.match(html, /Im Paket fehlt die Datenstruktur für die Ausstattung\./);
    assert.doesNotMatch(html, /Paket-Vorschlag !45 ansehen/);
  });

  it("ticks all three stages once the use case is in the catalogue", () => {
    const html = panel("radverkehr");
    assert.equal(stages(html), 3);
    inOrder(html, "Eingereicht", "In Prüfung", "Im Katalog");
    assert.equal(count(html, 'data-mark="done"'), 3);
    assert.equal(count(html, 'aria-current="step"'), 0);
    assert.doesNotMatch(html, /Katalog-Eintrag vorschlagen<\/button>|Stand prüfen/);
  });
});

describe("the wizard's page for a share already handed in", () => {
  it("tells the team's reason for a no to the package", () => {
    const row = rowsOf(seedWorld(NOW)).find((one) => one.slug === "spielplaetze")!;
    const html = renderToStaticMarkup(
      createElement(SubmittedShare, { shared: { slug: row.slug, version: row.version }, row, reading: "read", person: PERSON, checking: false, proposing: false, onCheck: noop, onPropose: noop }),
    );
    assert.match(html, /Im Paket fehlt die Datenstruktur für die Ausstattung\./);
  });
});

describe("Teilen, one review in words", () => {
  const tabbed = shareTabs(rowsOf(seedWorld(NOW)), { instance: HERE, person: PERSON, now: NOW });

  it("counts no reviews on the tabs", () => {
    assert.doesNotMatch(Object.values(TAB_LEADS).join(" "), /beide Prüfungen|zwei Prüfungen/);
    assert.match(renderToStaticMarkup(createElement(EmptyTab, { tab: "published" })), /wenn die Prüfung durch ist/);
  });

  it("names an open proposal by what is in review", () => {
    const open = { slug: "baumkataster", version: "1.0.0", url: "/export/gitlab/merge_requests/41" };
    assert.match(busyRefusal({ ...open, kind: "bundle", iid: 41 }), /\(Version 1\.0\.0, Paket in Prüfung, Vorschlag !41\)/);
    assert.match(busyRefusal({ ...open, kind: "catalog", iid: 44 }), /\(Version 1\.0\.0, Katalog-Eintrag in Prüfung, Vorschlag !44\)/);
    assert.equal(stageNotice({ kind: "busy", rows: tabbed.busy.get("baumkataster")! }, "Baumkataster")?.text, "Für „Baumkataster“ läuft schon ein Vorschlag (Version 1.0.0, Paket in Prüfung).");
    assert.equal(stageNotice({ kind: "busy", rows: tabbed.busy.get("abfall")! }, "Abfallbehälter")?.text, "Für „Abfallbehälter“ läuft schon ein Vorschlag (Version 1.1.0, Katalog-Eintrag in Prüfung).");
  });
});
