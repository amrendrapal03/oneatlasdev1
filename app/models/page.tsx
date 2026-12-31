import type { Metadata } from "next";
import { ModelExplorer } from "@/components/model-explorer";
import { PageIntro } from "@/components/page-intro";
import { snapshotDay } from "@/lib/data";
import { catalogBest } from "@/lib/insights";
import { allRows, firstPage, tableFile } from "@/lib/table-file";

export const metadata: Metadata = {
  title: "All AI models",
  description: "Every AI model with scores, monthly cost, context, inputs, and providers. Filter, sort, and share the view.",
  alternates: { canonical: "/models" },
};

export default function ModelsPage() {
  const rows = allRows();
  const { page, start, tested } = firstPage(rows);
  return (
    <>
      <div className="wrap">
        <PageIntro title="Models" description="Pick a view for your question: how good, how much, what it can do, or how safe a bet. The address keeps your filters." />
      </div>
      <ModelExplorer first={tableFile(page)} later={{ tested, all: rows.length, start }} asOf={snapshotDay()} best={catalogBest()} />
    </>
  );
}
