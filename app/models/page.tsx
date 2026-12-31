import type { Metadata } from "next";
import { ModelExplorer } from "@/components/model-explorer";
import { PageIntro } from "@/components/page-intro";
import { labBrands, listModels, providerBrands, snapshotDay } from "@/lib/data";
import { toRow } from "@/lib/rows";

export const metadata: Metadata = {
  title: "All AI models",
  description: "Every AI model with scores, monthly cost, context, inputs, and providers. Filter, sort, and share the view.",
  alternates: { canonical: "/models" },
};

export default function ModelsPage() {
  const models = listModels();
  return (
    <>
      <div className="wrap">
        <PageIntro title="Models" description="Pick a view for your question: how good, how much, what it can do, or how safe a bet. The address keeps your filters." />
      </div>
      <ModelExplorer rows={models.map(toRow)} labs={labBrands()} providers={providerBrands()} asOf={snapshotDay()} />
    </>
  );
}
