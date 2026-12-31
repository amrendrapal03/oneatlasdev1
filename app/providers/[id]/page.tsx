import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/copy-button";
import { Section } from "@/components/detail";
import { CarriedTable } from "@/components/directory-tables";
import { Icon } from "@/components/icons";
import { PageIntro } from "@/components/page-intro";
import { getProvider, labBrand, listProviders, offeringsByProvider } from "@/lib/data";
import { packRows } from "@/lib/pack";
import { providerHref } from "@/lib/format";

type Params = { id: string };

export const dynamicParams = false;

export function generateStaticParams() {
  return listProviders().map((provider) => ({ id: provider.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const provider = getProvider((await params).id);
  if (!provider) return { title: "Provider not found" };
  return {
    title: `${provider.name}: models and pricing`,
    description: `${provider.modelCount} models from ${provider.labCount} labs on ${provider.name}, with prices, context, and capabilities.`,
    alternates: { canonical: providerHref(provider.id) },
  };
}

export default async function ProviderPage({ params }: { params: Promise<Params> }) {
  const provider = getProvider((await params).id);
  if (!provider || provider.modelCount === 0) notFound();
  const rows = offeringsByProvider(provider.id).map(({ model, offering }) => ({
    id: model.id,
    name: model.name,
    lab: labBrand(model.lab),
    modelId: offering.modelId,
    context: offering.context,
    outputLimit: offering.outputLimit,
    cost: offering.cost,
    reasoning: offering.reasoning,
    toolCall: offering.toolCall,
    structuredOutput: offering.structuredOutput,
    lastUpdated: offering.lastUpdated,
  }));
  const connect = [
    ...(provider.api ? [["API address", provider.api]] : []),
    ...provider.env.map((env) => ["Environment variable", env]),
    ...(provider.npm ? [["npm package", provider.npm]] : []),
  ];

  return (
    <article className="wrap">
      <PageIntro
        crumbs={[{ href: "/providers/", label: "Providers" }, { label: provider.name }]}
        title={provider.name}
        description={`${provider.modelCount.toLocaleString("en-US")} ${provider.modelCount === 1 ? "model" : "models"} from ${provider.labCount.toLocaleString("en-US")} ${provider.labCount === 1 ? "lab" : "labs"}.`}
        aside={
          provider.doc ? (
            <a href={provider.doc} className="btn btn-outline" rel="noopener">
              Read the docs <Icon name="external" size={14} />
            </a>
          ) : null
        }
      />

      {connect.length ? (
        <section aria-label="Connection details" className="bg-surface px-4">
          <dl className="grid gap-x-10 md:grid-cols-2 xl:grid-cols-3">
            {connect.map(([label, value]) => (
              <div key={value} className="flex min-w-0 items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <dt className="text-[0.8125rem] text-muted">{label}</dt>
                  <dd className="code truncate" title={value}>{value}</dd>
                </div>
                <CopyButton value={value} />
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <Section id="models" title="Models on this provider" note="Prices in USD per 1M tokens" className="mt-7">
        <CarriedTable packed={packRows(rows)} provider={provider.name} />
      </Section>
    </article>
  );
}
