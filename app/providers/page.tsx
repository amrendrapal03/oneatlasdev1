import type { Metadata } from "next";
import { ProvidersTable } from "@/components/directory-tables";
import { PageIntro } from "@/components/page-intro";
import { listModels, listProviders } from "@/lib/data";
import { packRows } from "@/lib/pack";
import { cheapestSellers, factsFor } from "@/lib/facts";

export const metadata: Metadata = {
  title: "AI model providers",
  description: "Every API that serves AI models, with how many models and labs each one carries.",
  alternates: { canonical: "/providers" },
};

export default function ProvidersPage() {
  const providers = listProviders();
  const listings = listModels().reduce((sum, model) => sum + model.offeringCount, 0);

  const tested = new Map<string, number>();
  const cheapest = new Map<string, number>();
  for (const model of listModels()) {
    if (factsFor(model).tests === 0) continue;
    for (const id of model.providers) tested.set(id, (tested.get(id) ?? 0) + 1);
    for (const id of cheapestSellers(model)) cheapest.set(id, (cheapest.get(id) ?? 0) + 1);
  }

  return (
    <div className="wrap">
      <PageIntro
        title="Providers"
        description="Where to buy: the APIs, clouds, and gateways that serve models, how many tested ones each carries, and how often it has the lowest price."
        stats={[
          { value: providers.length.toLocaleString("en-US"), label: "Providers" },
          { value: listings.toLocaleString("en-US"), label: "Listings" },
        ]}
      />
      <div>
        <ProvidersTable
          packed={packRows(providers.map((provider) => ({
            id: provider.id,
            name: provider.name,
            logo: provider.logo,
            models: provider.modelCount,
            labs: provider.labCount,
            doc: provider.doc,
            npm: provider.npm,
            api: provider.api,
            tested: tested.get(provider.id) ?? 0,
            cheapest: cheapest.get(provider.id) ?? 0,
          })))}
        />
      </div>
    </div>
  );
}
