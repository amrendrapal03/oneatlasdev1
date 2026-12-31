import type { Metadata } from "next";
import { LabsTable, type LabRow } from "@/components/directory-tables";
import { PageIntro } from "@/components/page-intro";
import { packRows } from "@/lib/pack";
import { factsFor } from "@/lib/facts";
import { blendedPrice } from "@/lib/format";
import type { Model } from "@/lib/types";
import { getModel, listLabs, listModels } from "@/lib/data";

export const metadata: Metadata = {
  title: "AI labs",
  description: "Every lab building AI models, with how many models each ships, how many are open weights, and how widely they are served.",
  alternates: { canonical: "/labs" },
};

export default function LabsPage() {
  const labs = listLabs();
  const models = listModels();
  const top = new Map<string, Model>();
  const cheapest = new Map<string, number>();
  for (const model of models) {
    if (model.intelligence !== null && model.intelligence > (top.get(model.lab)?.intelligence ?? -1)) top.set(model.lab, model);
    const blended = blendedPrice(model.cost.input, model.cost.output);
    if (blended && factsFor(model).tests > 0) cheapest.set(model.lab, Math.min(cheapest.get(model.lab) ?? Infinity, blended));
  }

  const rows: LabRow[] = labs.map((lab) => {
    const best = top.get(lab.id);
    const latest = lab.latest ? getModel(lab.latest) : null;
    return {
      id: lab.id,
      name: lab.name,
      logo: lab.logo,
      models: lab.modelCount,
      open: lab.openCount,
      providers: lab.providerCount,
      topScore: top.get(lab.id)?.intelligence ?? null,
      topModel: best ? { id: best.id, name: best.name } : null,
      cheapest: cheapest.get(lab.id) ?? null,
      latest: latest ? { id: latest.id, name: latest.name, date: latest.releaseDate } : null,
    };
  });

  return (
    <div className="wrap">
      <PageIntro
        title="Labs"
        description="Who makes the models: the best and cheapest each lab offers, how much is open, and what it shipped last."
        stats={[
          { value: labs.length.toLocaleString("en-US"), label: "Labs" },
          { value: models.length.toLocaleString("en-US"), label: "Models" },
          { value: models.filter((model) => model.openWeights).length.toLocaleString("en-US"), label: "Open weights" },
        ]}
      />
      <div>
        <LabsTable packed={packRows(rows)} />
      </div>
    </div>
  );
}
