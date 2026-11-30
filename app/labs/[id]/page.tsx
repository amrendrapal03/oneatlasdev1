import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { HeroInsights, toneFor } from "@/components/hero";
import { ModelIndex } from "@/components/model-index";
import { Crumbs } from "@/components/page-intro";
import { getLab, labBrands, listLabs, listModels, providerBrands, snapshotDay, toRow } from "@/lib/data";
import { labHref } from "@/lib/format";
import { capabilityShares, releasesByMonth, type MonthCount, type Share } from "@/lib/insights";
import type { Lab } from "@/lib/types";

type Params = { id: string };

export const dynamicParams = false;

export function generateStaticParams() {
  return listLabs().map((lab) => ({ id: lab.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const lab = getLab((await params).id);
  if (!lab) return { title: "Lab not found" };
  return {
    title: `${lab.name} models: pricing, context, benchmarks`,
    description: `All ${lab.modelCount} ${lab.name} models with context, price, capabilities, and providers.`,
    alternates: { canonical: labHref(lab.id) },
  };
}

export default async function LabPage({ params }: { params: Promise<Params> }) {
  const lab = getLab((await params).id);
  if (!lab) notFound();
  const models = listModels().filter((model) => model.lab === lab.id);
  const families = new Set(models.map((model) => model.family).filter(Boolean)).size;
  const stats = [
    ["Models", lab.modelCount],
    ["Open weights", lab.openCount],
    ["Families", families],
    ["Providers", lab.providerCount],
  ] as const;

  return (
    <ModelIndex
      rows={models.map(toRow)}
      labs={labBrands()}
      providers={providerBrands()}
      lockedLab={lab.id}
      asOf={snapshotDay()}
      heading={<LabHeading lab={lab} stats={stats} releases={releasesByMonth(models, snapshotDay())} shares={capabilityShares(models)} />}
    />
  );
}

function LabHeading({
  lab,
  stats,
  releases,
  shares,
}: {
  lab: Lab;
  stats: readonly (readonly [string, number])[];
  releases: MonthCount[];
  shares: Share[];
}) {
  return (
    <div>
      <Crumbs items={[{ href: "/labs/", label: "Labs" }, { label: lab.name }]} />
      <div className="mt-5 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_32rem] xl:grid-cols-[minmax(0,1fr)_36rem]">
        <div className="flex items-center gap-5">
          <span className="hero-logo">
            <BrandLogo brand={lab} size="xl" />
          </span>
          <div>
            <h1 className="hero-title">{lab.name}</h1>
            <p className="mt-2 text-[1.02rem] text-ink-2">{`Every ${lab.name} model, with specs, prices, and where to run it.`}</p>
          </div>
        </div>
        <HeroInsights tone={toneFor(lab.id)} stats={stats} releases={releases} shares={shares} />
      </div>
    </div>
  );
}
