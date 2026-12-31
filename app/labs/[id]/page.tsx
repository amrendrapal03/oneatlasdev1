import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModelExplorer } from "@/components/model-explorer";
import { PageIntro } from "@/components/page-intro";
import { getLab, labBrands, listLabs, listModels, providerBrands, snapshotDay } from "@/lib/data";
import { toRow } from "@/lib/rows";
import { labHref } from "@/lib/format";
import { capabilityShares, catalogBest, releasesByMonth } from "@/lib/insights";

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
  const n = (value: number) => value.toLocaleString("en-US");
  const months = releasesByMonth(models, snapshotDay());
  const peak = Math.max(1, ...months.map((month) => month.count));
  const released = months.reduce((sum, month) => sum + month.count, 0);
  const verbs: Record<string, string> = { "Tool calling": "can call tools", Reasoning: "can reason", "Vision input": "read images" };
  const shares = capabilityShares(models).filter((share) => verbs[share.label]).map((share) => ({ ...share, verb: verbs[share.label] }));
  const families = new Set(models.map((model) => model.family).filter(Boolean)).size;

  return (
    <>
      <div className="wrap">
        <PageIntro
          crumbs={[{ href: "/labs/", label: "Labs" }, { label: lab.name }]}
          title={lab.name}
          description={
            <>
              {n(lab.modelCount)} {lab.modelCount === 1 ? "model" : "models"} in {n(families)} {families === 1 ? "family" : "families"}, {lab.openCount ? `${n(lab.openCount)} with open weights` : "none with open weights"}, sold by {n(lab.providerCount)} {lab.providerCount === 1 ? "provider" : "providers"}.{" "}
              {shares.map((share, index) => `${index ? (index === shares.length - 1 ? " and " : ", ") : ""}${Math.round((share.count / Math.max(1, share.total)) * 100)}% ${share.verb}`).join("")}.
            </>
          }
          aside={
            released ? (
              <figure>
                <div className="flex h-12 w-56 items-end gap-1" role="img" aria-label={`Releases each month: ${months.map((month) => `${month.label} ${month.count}`).join(", ")}`}>
                  {months.map((month) => (
                    <span key={month.key} title={`${month.label}: ${month.count}`} className="flex-1 bg-[var(--band-pick)]" style={{ height: month.count ? `${Math.max(6, (month.count / peak) * 100)}%` : "2px" }} />
                  ))}
                </div>
                <figcaption className="mt-1.5 text-[0.8125rem] text-[var(--band-soft)]">
                  {n(released)} {released === 1 ? "release" : "releases"} in 12 months
                </figcaption>
              </figure>
            ) : null
          }
        />
      </div>
      <ModelExplorer rows={models.map(toRow)} labs={labBrands()} providers={providerBrands()} lockedLab={lab.id} asOf={snapshotDay()} defaultScope="all" best={catalogBest()} />
    </>
  );
}
