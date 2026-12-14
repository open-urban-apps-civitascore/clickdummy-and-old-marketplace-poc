import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { DemoDataHighlight } from "@/components/use-cases/demo-data-highlight";
import { HowItWorksSection } from "@/components/use-cases/how-it-works";
import { InstalledOverview } from "@/components/use-cases/installed-overview";
import { LogicModel } from "@/components/use-cases/logic-model";
import { TechnicalFacts } from "@/components/use-cases/technical-facts";
import { UseCaseInfobox } from "@/components/use-cases/use-case-infobox";
import { destinations, whatHappened } from "@/lib/installed-overview";
import { mockRepoListIndex } from "@/lib/server/mock/fixtures/catalog";
import { mockInstalledSeed } from "@/lib/server/mock/installed-seed";
import { howItWorksSchema, type InstalledUseCase } from "@/types/use-cases";

const useCases = mockRepoListIndex.useCases;
const byId = (id: string) => {
  const found = useCases.find((useCase) => useCase.id === id);
  assert.ok(found, id);
  return found;
};
const traffic = byId("musterhausen-trafficcounter");
const [running, draft] = mockInstalledSeed;
const places = (installation: InstalledUseCase, surfaces = traffic.endUserSurfaces) => destinations(installation, surfaces).map(({ place }) => place);
/** The visible text, one space between the elements. */
const text = (html: string) => html.replace(/<svg.*?<\/svg>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("the detail page", () => {
  it("shows every installable use case as a picture and a table of its data", () => {
    const installable = useCases.filter(({ includedArtifacts }) => includedArtifacts.length > 0);
    assert.equal(installable.length, 5);
    for (const useCase of installable) {
      assert.ok(useCase.howItWorks, useCase.id);
      const shown = text(renderToStaticMarkup(createElement(HowItWorksSection, { useCase })));
      for (const part of ["So funktioniert es", "Datenquelle", "Pipeline", "Gespeichert als", "Zu sehen in", "Was hineingeht", "Was am Ende da ist", "Beispiel"]) {
        assert.ok(shown.includes(part), `${useCase.id}: ${part}`);
      }
    }
  });

  it("leaves the picture out where nothing can be installed", () => {
    assert.equal(renderToStaticMarkup(createElement(HowItWorksSection, { useCase: byId("musterstadt-hitzeinseln") })), "");
  });

  it("refuses example rows that do not fit their columns", () => {
    const step = { title: "x" };
    assert.equal(howItWorksSchema.safeParse({ source: step, pipeline: step, storage: step, fields: [{ to: "a" }, { to: "b" }], samples: [["1"]] }).success, false);
  });

  it("shows example data as a table, not as JSON", () => {
    assert.ok(traffic.demoData && traffic.howItWorks);
    const html = renderToStaticMarkup(createElement(DemoDataHighlight, { demoData: traffic.demoData, howItWorks: traffic.howItWorks }));
    assert.equal(html.match(/<tr>/g)?.length, traffic.howItWorks.samples.length + 1);
    assert.doesNotMatch(html, /[{}]/);
  });

  it("names the four steps of the field, each explained by a question, one bullet per point", () => {
    for (const useCase of useCases) {
      const html = renderToStaticMarkup(createElement(LogicModel, { useCase }));
      const points = Object.values(useCase.implementation?.logicModel ?? {}).flatMap((value) => value?.split("\n") ?? []);
      assert.deepEqual([...html.matchAll(/<h3[^>]*>([^<]*)</g)].map(([, term]) => term), ["Input", "Output", "Outcome", "Impact"], useCase.id);
      assert.match(text(html), /Input Was wurde eingesetzt\?.*Impact Was soll es langfristig bewirken\?/, useCase.id);
      assert.equal(html.match(/<li>/g)?.length, points.length, useCase.id);
    }
  });

  it("shows Output as something to open and Outcome as something starting to grow", () => {
    const html = renderToStaticMarkup(createElement(LogicModel, { useCase: traffic }));
    assert.match(html, /lucide-app-window[\s\S]*lucide-sprout/);
    assert.doesNotMatch(html, /lucide-circle-check|lucide-trending-up/);
  });

  it("asks for the four steps by their names in the sharing form too", async () => {
    const { METADATA_GROUPS } = await import("@teilen/lib/export/metadata");
    const impact = METADATA_GROUPS.find(({ id }) => id === "wirkung");
    assert.deepEqual(impact?.fields.map(({ label }) => label), [
      "Input - Was wurde eingesetzt?",
      "Output - Was ist entstanden?",
      "Outcome - Was hat sich dadurch geändert?",
      "Impact - Was soll es langfristig bewirken?",
    ]);
    assert.ok(impact?.fields.every(({ hint }) => hint?.startsWith("Zum Beispiel: ")));
  });

  it("lists the technical facts as plain text without boxes", () => {
    const html = renderToStaticMarkup(createElement(TechnicalFacts, { useCase: traffic }));
    assert.match(text(html), /Technische Eckdaten.*Datenstrukturen.*TrafficCounterReading.*Läuft mit.*Core 2/);
    assert.doesNotMatch(html, /rounded|<button|data-slot="badge"/);
  });

  it("keeps „Auf einen Blick“ calm: a title, groups split by a rule, one weight for values", () => {
    const withPartners = { ...traffic, implementation: { ...traffic.implementation, collaboration: { wanted: true, seeking: "Eine zweite Stadt" } } };
    const html = renderToStaticMarkup(createElement(UseCaseInfobox, { useCase: withPartners }));
    assert.equal(html.match(/<h3/g)?.length, 1);
    assert.match(html, /<section aria-label="Einordnung"/);
    assert.doesNotMatch(html, /uppercase|size-7|<dd[^>]*font-medium/);
    assert.match(text(html), /Kooperationsbedarf.*Eine zweite Stadt/);
  });

  it("sets the technical facts as small print, below every section heading", () => {
    const html = renderToStaticMarkup(createElement(TechnicalFacts, { useCase: traffic }));
    assert.match(html, /<h2[^>]*class="[^"]*text-xs[^"]*"[^>]*>Technische Eckdaten/);
    assert.match(html, /<dl[^>]*class="[^"]*\[&amp;_dd\]:text-xs/);
  });
});

describe("after an installation", () => {
  it("says in one sentence what is there now and whether data runs", () => {
    assert.equal(whatHappened(running), "In Ihrer Instanz gibt es jetzt den Datensatz „TrafficCounter Musterhausen“. Demo-Daten laufen schon hinein.");
    assert.match(whatHappened(draft), /noch ein Entwurf/);
    assert.match(whatHappened({ ...running, status: "READY" }), /sobald er freigegeben ist/);
    assert.match(whatHappened({ ...running, status: "PROVISIONING" }), /gerade noch eingerichtet/);
  });

  it("puts the dashboard first once data runs, the dataset before that", () => {
    assert.deepEqual(places(running), ["dashboard", "datensatz", "demo-daten"]);
    assert.deepEqual(places({ ...running, status: "READY" }), ["datensatz", "demo-daten", "dashboard"]);
    assert.deepEqual(places({ ...running, status: "PROVISIONING" }), ["dashboard", "datensatz", "demo-daten"]);
  });

  it("offers a map where there is no dashboard, and the simulator only with demo data", () => {
    assert.deepEqual(places({ ...running, dataSourceMode: "own" }, byId("musterland-notunterkuenfte").endUserSurfaces), ["karte", "datensatz"]);
    assert.deepEqual(places(running, []), ["datensatz", "demo-daten"]);
  });

  it("shows the sentence, the ways on and the parts, with the real source", () => {
    const shown = text(renderToStaticMarkup(createElement(InstalledOverview, { installation: running, entry: traffic })));
    assert.match(shown, /Dashboard öffnen.*Datensatz ansehen.*Demo-Daten steuern.*Das wurde eingerichtet.*Datenquelle Demo-Daten/);
    assert.match(text(renderToStaticMarkup(createElement(InstalledOverview, { installation: draft, entry: byId("tree-register-starter") }))), /Datenquelle Noch nicht angeschlossen/);
  });

  it("still works when the entry has left the catalogue", () => {
    assert.match(text(renderToStaticMarkup(createElement(InstalledOverview, { installation: running }))), /Datensatz ansehen/);
  });
});

describe("the front page", () => {
  it("links each section's title to its list", async () => {
    const { RecentlyAdded } = await import("@/components/marketplace/recently-added");
    const html = renderToStaticMarkup(
      createElement(RecentlyAdded, {
        heading: "Zuletzt hinzugefügt",
        sections: [
          {
            kind: "addon",
            label: "Add-ons",
            href: "/marketplace/addons",
            total: 1,
            entries: [{ kind: "addon", id: "a", title: "Node-RED", summary: "", meta: "", addedAt: "2026-12-01", href: "/marketplace/addons/a" }],
          },
        ],
      }),
    );
    assert.match(html, /<h3[^>]*><a[^>]*href="\/marketplace\/addons"[^>]*>Add-ons<\/a><\/h3>/);
  });
});
