import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { checksOf, FieldChecksProvider, OpenFields, SelectField, TextField } from "@teilen/components/export/form-field";
import { PackageChecklist } from "@teilen/components/export/package-checklist";
import { DemoGroup } from "@teilen/components/export/package-contents";
import { ListedShare } from "@teilen/components/export/submitted-share";
import { addressChecks, basicsChecks, metadataProblems, problemsOf } from "@teilen/lib/export/field-checks";
import { LICENSES, licenseOptions } from "@teilen/lib/export/licenses";
import { asLink, isLink } from "@teilen/lib/export/links";
import { draftMetadata, metadataDraft, parseExportMetadata } from "@teilen/lib/export/metadata";
import { packageChecklist } from "@teilen/lib/export/package-checklist";
import { partState, partWords, voluntaryParts } from "@teilen/lib/export/steckbrief-progress";
import { PLAYED_DATASETS } from "@teilen/lib/played/datasets";

const noop = () => {};
const BASICS = {
  displayName: "Schwimmbäder", description: "Auslastung der Bäder.", keywords: "", maintainer: "Stadt Musterstadt", maintainerOrg: "musterstadt",
  license: "EUPL-1.2", version: "1.0.0", publisher: "musterstadt", slug: "schwimmbaeder", domain: "general", changeNote: "",
} as Parameters<typeof basicsChecks>[0];
const draft = (fields: Record<string, string>) => ({ ...metadataDraft(), fields: { ...metadataDraft().fields, ...fields } });
const ids = (problems: { id: string }[]) => problems.map(({ id }) => id);

describe("a link as people type it", () => {
  it("gets its https:// from us", () => {
    assert.equal(asLink(" www.musterhausen.de/baeder "), "https://www.musterhausen.de/baeder");
    assert.equal(asLink("http://musterhausen.de"), "https://musterhausen.de");
    assert.equal(asLink("https://musterhausen.de"), "https://musterhausen.de");
    assert.equal(asLink(""), "");
  });

  it("is refused when it is none", () => {
    for (const text of ["www.musterhausen.de:8080/x", "musterhausen.de"]) assert.ok(isLink(text), text);
    for (const text of ["Projektseite", "siehe unsere Webseite.", "mailto:a@b.de", "a@b.de", "1.5"]) assert.ok(!isLink(text), text);
  });

  it("goes into the entry as a whole link the catalogue takes", () => {
    const sent = draftMetadata(draft({ "implementation.reference.url": "www.musterhausen.de/baeder" }));
    assert.equal(parseExportMetadata(JSON.stringify(sent)).data?.implementation?.reference?.url, "https://www.musterhausen.de/baeder");
  });
});

describe("what is wrong, said at the field", () => {
  it("finds nothing in a complete form", () => {
    assert.deepEqual(problemsOf([...basicsChecks(BASICS, false), ...addressChecks(BASICS)]), []);
    assert.deepEqual(metadataProblems(metadataDraft(), true), []);
  });

  it("names the empty and the wrong required fields in the order of the form", () => {
    const basics = { ...BASICS, displayName: " ", version: "1.0", maintainerOrg: "", slug: "Schwimm bäder" };
    assert.deepEqual(ids(problemsOf([...basicsChecks(basics, true), ...addressChecks(basics)])), ["name-im-katalog", "herausgeber", "version", "was-geaendert", "adresse-slug"]);
  });

  it("checks voluntary fields only when something is in them", () => {
    const problems = metadataProblems(draft({ "contact.email": "smartcity", "implementation.reference.url": "unsere Seite" }), true);
    assert.deepEqual(ids(problems), ["contact.email", "implementation.reference.url"]);
    assert.match(problems[1].text, /^Das ist kein Link\. Zum Beispiel: www\./);
  });

  it("asks for a way to reach a contact", () => {
    assert.deepEqual(ids(metadataProblems(draft({ "contact.name": "Team Smart City" }), true)), ["contact.url"]);
    assert.deepEqual(metadataProblems(draft({ "contact.name": "Team", "contact.url": "www.musterhausen.de" }), true), []);
  });

  it("stays quiet until the field was left, and speaks everywhere once the person wants to go on", () => {
    const problems = [{ id: "a", label: "A", text: "leer", missing: true }, { id: "b", label: "B", text: "falsch" }];
    assert.deepEqual([...checksOf(problems, new Set(), false).shown.keys()], []);
    assert.deepEqual(ids(checksOf(problems, new Set(), false).open), ["a"]);
    assert.deepEqual([...checksOf(problems, new Set(["b"]), false).shown.keys()], ["b"]);
    assert.deepEqual([...checksOf(problems, new Set(), true).shown.keys()], ["a", "b"]);
  });

  it("ties the message to its field", () => {
    const checks = { shown: new Map([["link", "Das ist kein Link."]]), open: [], refused: false, leave: noop, passes: () => false };
    const field = createElement(TextField, { id: "link", label: "Link", value: "x", onChange: noop, type: "url", hint: "Eine Seite." });
    const html = renderToStaticMarkup(createElement(FieldChecksProvider, { value: checks }, field));
    assert.match(html, /aria-invalid="true" aria-describedby="link-fehler link-hinweis"/);
    assert.match(html, /id="link-fehler"[\s\S]*Das ist kein Link\./);
  });

  it("counts what is still missing", () => {
    const text = (count: number) => renderToStaticMarkup(createElement(OpenFields, { open: [{ id: "a", label: "Name", text: "" }, { id: "b", label: "Lizenz", text: "" }].slice(0, count) }));
    assert.match(text(1), /^Eine Angabe fehlt noch: /);
    assert.match(text(2), /^2 Angaben fehlen noch: /);
  });
});

describe("the parts of the Steckbrief", () => {
  it("asks for no pictures and no second name for the link", () => {
    const parts = voluntaryParts(metadataDraft(), "", false);
    assert.ok(!ids(parts).includes("bilder"));
    assert.ok(!parts.flatMap((part) => part.marks).some((mark) => mark.id === "implementation.reference.source"));
  });

  it("calls an empty voluntary part voluntary, and a wrong one wrong", () => {
    const contact = voluntaryParts(draft({ "contact.email": "smartcity" }), "", false).find((part) => part.id === "kontakt")!;
    assert.equal(partWords(voluntaryParts(metadataDraft(), "", false)[1]), "freiwillig");
    assert.equal(partState(contact), "some");
    assert.equal(partState(contact, new Set(["contact.email"])), "wrong");
  });
});

describe("a dataset that is not ready", () => {
  const test = PLAYED_DATASETS.find((dataset) => dataset.id === "test")!;
  const parking = PLAYED_DATASETS.find((dataset) => dataset.id === "parken")!;

  it("says once that it is empty and what a package needs", () => {
    const html = renderToStaticMarkup(createElement(PackageChecklist, { artifacts: test.artifacts, portalHref: "https://portal.musterstadt.example/datasets/test", onReload: noop }));
    assert.match(html, /Dieser Datensatz ist noch leer/);
    assert.match(html, /Datensatz im Portal öffnen[\s\S]*Neu laden/);
    assert.equal(html.match(/>fehlt/g)?.length, 4);
    assert.doesNotMatch(html, /prüfen/);
  });

  it("marks what is already there", () => {
    assert.deepEqual(packageChecklist(parking.artifacts).filter(({ present }) => present).map(({ type }) => type), ["source", "sink"]);
  });

  it("offers no new reading where nothing can have changed", () => {
    const group = (sources: typeof test.demo) => renderToStaticMarkup(createElement(DemoGroup, { demo: { sources }, excluded: new Set<string>(), wanted: new Set<string>(), onToggle: noop, onReload: noop, adjust: { onAdjust: noop } }));
    assert.doesNotMatch(group([]), /Neu laden|prüfen/);
    assert.match(group(PLAYED_DATASETS[0].demo), /Neu laden/);
  });
});

it("a finished share says so and leads to its entry", () => {
  const html = renderToStaticMarkup(createElement(ListedShare, { name: "Schwimmbäder", version: "1.0.0", packageId: "urn:musterstadt:usecase:schwimmbaeder" }));
  assert.match(html, /„Schwimmbäder“ ist jetzt im Katalog/);
  assert.match(html, /href="\/use-cases\/musterstadt\/schwimmbaeder"/);
});

describe("the licence", () => {
  it("is chosen from a list, the usual one for administrations first", () => {
    assert.equal(LICENSES[0].value, "EUPL-1.2");
    assert.equal(licenseOptions("MIT"), LICENSES);
    assert.equal(licenseOptions(""), LICENSES);
  });

  it("keeps a licence of an earlier version that is not in the list", () => {
    assert.deepEqual(licenseOptions("CC-BY-4.0").map(({ value }) => value).slice(0, 2), ["CC-BY-4.0", "EUPL-1.2"]);
  });

  it("is a labelled dropdown that shows its message like a text field", () => {
    const html = renderToStaticMarkup(
      createElement(
        FieldChecksProvider,
        { value: { ...checksOf([{ id: "lizenz", label: "Lizenz", text: "Bitte eine Lizenz wählen." }], new Set(["lizenz"]), false), refused: false, leave: noop, passes: () => true } },
        createElement(SelectField, { id: "lizenz", label: "Lizenz", required: true, value: "", onChange: noop, options: LICENSES }),
      ),
    );
    assert.match(html, /<label for="lizenz">Lizenz \*<\/label>/);
    assert.match(html, /<button[^>]*id="lizenz"[^>]*aria-invalid="true"/);
    assert.match(html, /Bitte eine Lizenz wählen\./);
  });
});
