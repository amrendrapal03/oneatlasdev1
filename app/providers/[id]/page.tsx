import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { Section, YesNo } from "@/components/detail";
import { ExternalIcon } from "@/components/icons";
import { Crumbs } from "@/components/page-intro";
import { getProvider, labBrand, listProviders, offeringsByProvider } from "@/lib/data";
import { formatDate, formatPrice, formatTokens, modelHref, providerHref } from "@/lib/format";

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
  const rows = offeringsByProvider(provider.id).sort(
    (a, b) => (b.offering.lastUpdated ?? "").localeCompare(a.offering.lastUpdated ?? "") || a.model.name.localeCompare(b.model.name),
  );

  return (
    <article className="wrap py-6 md:py-8">
      <Crumbs items={[{ href: "/providers/", label: "Providers" }, { label: provider.name }]} />
      <header className="mt-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <BrandLogo brand={provider} size="xl" />
          <div className="min-w-0">
            <h1 className="title">{provider.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {provider.doc ? (
                <a href={provider.doc} className="pill hover:border-ink" rel="noopener">
                  Docs <ExternalIcon size={11} />
                </a>
              ) : null}
              {provider.npm ? <code className="pill font-mono">{provider.npm}</code> : null}
              {provider.env.map((env) => (
                <code key={env} className="pill font-mono">
                  {env}
                </code>
              ))}
              {provider.api ? <code className="pill max-w-72 truncate font-mono">{provider.api}</code> : null}
            </div>
          </div>
        </div>
        <dl className="flex gap-6">
          {[
            ["Models", String(provider.modelCount)],
            ["Labs", String(provider.labCount)],
          ].map(([label, value]) => (
            <div key={label}>
              <dd className="mono text-[1.05rem] font-medium tracking-[-0.03em]">{value}</dd>
              <dt className="text-[0.72rem] text-muted">{label}</dt>
            </div>
          ))}
        </dl>
      </header>

      <Section title="Models on this provider" note="USD per 1M tokens" className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[72rem] text-[0.82rem]">
            <thead>
              <tr className="bg-canvas text-left text-[0.7rem] text-muted">
                {["Model", "Provider model ID", "Context", "Output", "Input $", "Output $", "Cache read", "Cache write", "Reasoning", "Tools", "Structured", "Updated"].map(
                  (label, index) => (
                    <th key={label} className={`px-3 py-2 font-medium whitespace-nowrap first:pl-5 ${index >= 2 && index <= 7 ? "text-right" : ""}`}>
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ model, offering }) => {
                const lab = labBrand(model.lab);
                return (
                  <tr key={`${model.id}-${offering.modelId}`} className="border-t border-hairline hover:bg-hover">
                    <td className="py-2 pr-3 pl-5">
                      <Link href={modelHref(model.id)} className="flex min-w-0 items-center gap-2.5 hover:text-accent">
                        <BrandLogo brand={lab} size="sm" />
                        <span className="min-w-0">
                          <span className="block max-w-[16rem] truncate font-medium">{model.name}</span>
                          <span className="block text-[0.72rem] text-muted">{lab.name}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="max-w-[15rem] truncate px-3 py-2 font-mono text-[0.72rem] text-ink-2" title={offering.modelId}>
                      {offering.modelId}
                    </td>
                    <td className="num px-3 py-2">{formatTokens(offering.context)}</td>
                    <td className="num px-3 py-2">{formatTokens(offering.outputLimit)}</td>
                    <td className="num px-3 py-2">{formatPrice(offering.cost.input)}</td>
                    <td className="num px-3 py-2">{formatPrice(offering.cost.output)}</td>
                    <td className="num px-3 py-2 text-muted">{formatPrice(offering.cost.cacheRead)}</td>
                    <td className="num px-3 py-2 text-muted">{formatPrice(offering.cost.cacheWrite)}</td>
                    <td className="px-3 py-2"><YesNo value={offering.reasoning} /></td>
                    <td className="px-3 py-2"><YesNo value={offering.toolCall} /></td>
                    <td className="px-3 py-2"><YesNo value={offering.structuredOutput} /></td>
                    <td className="px-3 py-2 whitespace-nowrap text-muted">{formatDate(offering.lastUpdated)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </article>
  );
}
