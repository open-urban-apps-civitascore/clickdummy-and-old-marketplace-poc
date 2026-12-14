import type { EndUserSurface, HowItWorks, InstalledUseCase } from "@/types/use-cases";

type Installation = Pick<InstalledUseCase, "useCaseId" | "status" | "dataSourceMode" | "createdDataset">;

/** What an installation did, in two sentences. */
export function whatHappened({ status, dataSourceMode: mode, createdDataset }: Installation): string {
  const made = `In Ihrer Instanz gibt es jetzt den Datensatz „${createdDataset.name}“.`;
  switch (status) {
    case "AVAILABLE":
      if (mode === "demo") return `${made} Demo-Daten laufen schon hinein.`;
      return mode === "own" ? `${made} Die Daten aus Ihrer Quelle laufen schon hinein.` : `${made} Er ist freigegeben.`;
    case "PROVISIONING":
      return `${made} Er wird gerade noch eingerichtet, das dauert meist weniger als eine Minute.`;
    case "READY":
      return `${made} Er ist fertig eingerichtet. Daten laufen hinein, sobald er freigegeben ist.`;
    case "DRAFT":
      return `${made} Er ist noch ein Entwurf. Daten laufen erst hinein, wenn eine Datenquelle angeschlossen und er freigegeben ist.`;
  }
}

/** PLAYED: where the portal, the dashboard and the simulator would open. */
export type Place = "dashboard" | "karte" | "datensatz" | "demo-daten";

export interface Destination {
  place: Place;
  label: string;
  hint: string;
  href: string;
}

/** The ways on from an installation, the most useful one first: what people look at once data runs, the dataset before that. */
export function destinations(installation: Installation, surfaces: Pick<EndUserSurface, "kind" | "label">[]): Destination[] {
  const to = (place: Place, label: string, hint: string): Destination => ({
    place,
    label,
    hint,
    href: `/installed/${installation.useCaseId}/gespielt/${place}`,
  });
  const running = installation.status === "AVAILABLE";
  // While it is being set up the order is already the final one, so no button moves under the pointer.
  const released = running || installation.status === "PROVISIONING";
  const dashboard = surfaces.find(({ kind }) => kind === "superset");
  const map = surfaces.find(({ kind }) => kind === "masterportal");
  const empty = "Noch leer, bis Daten laufen";
  const view = dashboard
    ? [to("dashboard", "Dashboard öffnen", running ? dashboard.label : empty)]
    : map
      ? [to("karte", "Karte öffnen", running ? map.label : empty)]
      : [];
  const dataset = to("datensatz", "Datensatz ansehen", released ? "Im Portal, mit Pipeline und Datenquelle" : "Im Portal, dort geben Sie ihn frei");
  const demo = installation.dataSourceMode === "demo" ? [to("demo-daten", "Demo-Daten steuern", "Im Simulator starten und anhalten")] : [];

  return released ? [...view, dataset, ...demo] : [dataset, ...demo, ...view];
}

/** The package's data path with the source this installation really uses. */
export function installedPath(howItWorks: HowItWorks, mode: InstalledUseCase["dataSourceMode"], contains?: string): Pick<HowItWorks, "source" | "pipeline" | "storage"> {
  if (mode === "demo") return { ...howItWorks, source: { title: "Demo-Daten", note: contains } };
  if (mode === "own") return { ...howItWorks, source: { title: "Ihre Datenquelle", note: howItWorks.source.title } };
  return { ...howItWorks, source: { title: "Noch nicht angeschlossen", note: `Gedacht für: ${howItWorks.source.title}` } };
}
