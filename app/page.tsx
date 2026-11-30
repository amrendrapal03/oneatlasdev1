import Link from "next/link";
import { HeroActions, HeroInsights } from "@/components/hero";
import { ArrowIcon } from "@/components/icons";
import { ModelIndex } from "@/components/model-index";
import { JsonLd } from "@/components/page-intro";
import { labBrands, listLabs, listModels, listProviders, providerBrands, snapshotDate, snapshotDay, toRow } from "@/lib/data";
import { modelHref } from "@/lib/format";
import { capabilityShares, releasesByMonth, type MonthCount, type Share } from "@/lib/insights";
import { site } from "@/lib/site";

export default function Home() {
  const models = listModels();
  const labs = listLabs();
  const providers = listProviders();
  const stats = [
    ["Models", models.length],
    ["Labs", labs.length],
    ["Providers", providers.length],
    ["API listings", models.reduce((sum, model) => sum + model.offeringCount, 0)],
  ] as const;

  return (
    <>
      <ModelIndex
        rows={models.map(toRow)}
        labs={labBrands()}
        providers={providerBrands()}
        heading={<Heading stats={stats} releases={releasesByMonth(models, snapshotDay())} shares={capabilityShares(models)} />}
        asOf={snapshotDay()}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "AI models",
          numberOfItems: models.length,
          itemListElement: models.slice(0, 100).map((model, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: `${site.url}${modelHref(model.id)}`,
            name: model.name,
          })),
        }}
      />
    </>
  );
}

function Heading({ stats, releases, shares }: { stats: readonly (readonly [string, number])[]; releases: MonthCount[]; shares: Share[] }) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_32rem] xl:grid-cols-[minmax(0,1fr)_36rem]">
      <div className="max-w-2xl">
        <p className="text-[0.82rem] font-medium text-muted">{`Updated ${snapshotDate()}`}</p>
        <h1 className="hero-title mt-3">Every AI model, compared.</h1>
        <p className="mt-4 max-w-xl text-[1.02rem] leading-relaxed text-ink-2">
          Specs, pricing, capabilities, and providers in one place. Sort any column, filter to what you need, and open a model for the full
          record.
        </p>
        <HeroActions>
          <Link href="/rankings/" prefetch={true} className="btn-ink">
            See rankings
          </Link>
          <Link href="/benchmarks/" prefetch={true} className="btn-line">
            Benchmarks
          </Link>
          <Link href="/labs/" prefetch={true} className="btn-text group">
            Browse labs <ArrowIcon size={14} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </HeroActions>
      </div>
      <HeroInsights stats={stats} releases={releases} shares={shares} />
    </div>
  );
}
