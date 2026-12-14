import { redirect } from "next/navigation";

import { getRepoListUseCases } from "@/lib/server/repo-list";

/** The marketplace's catalogue addresses, which „Teilen“ links to: to the entry here, else to the list. */
export default async function CatalogueAddressPage({ params }: { params: Promise<{ entry?: string[] }> }) {
  const slug = (await params).entry?.at(-1);
  const useCase = (await getRepoListUseCases()).find(({ id }) => id === slug);
  redirect(useCase ? `/marketplace/use-cases/${useCase.id}` : "/marketplace/use-cases");
}
