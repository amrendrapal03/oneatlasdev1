import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { PageIntro } from "@/components/page-intro";
import { getModel, listLabs, listModels } from "@/lib/data";
import { formatDate, labHref } from "@/lib/format";

export const metadata: Metadata = {
  title: "AI labs",
  description: "Every lab building AI models, with how many models each ships, how many are open weights, and how widely they are served.",
  alternates: { canonical: "/labs" },
};

export default function LabsPage() {
  const labs = listLabs();
  const models = listModels();

  return (
    <div className="wrap py-6 md:py-8">
      <PageIntro
        title="Labs"
        description="The companies and research groups behind every model in the catalog."
        stats={[
          { value: String(labs.length), label: "Labs" },
          { value: models.length.toLocaleString("en-US"), label: "Models" },
          { value: String(models.filter((model) => model.openWeights).length), label: "Open weights" },
        ]}
      />
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {labs.map((lab) => {
          const latest = lab.latest ? getModel(lab.latest) : null;
          return (
            <li key={lab.id}>
              <Link href={labHref(lab.id)} className="surface flex h-full flex-col gap-3 px-4 py-4 transition-colors hover:border-ink">
                <span className="flex items-center gap-3">
                  <BrandLogo brand={lab} size="lg" />
                  <span className="min-w-0">
                    <span className="block truncate text-[0.95rem] font-semibold tracking-[-0.015em]">{lab.name}</span>
                    <span className="block text-[0.74rem] text-muted">
                      {lab.modelCount} models{lab.openCount ? ` · ${lab.openCount} open` : ""}
                    </span>
                  </span>
                </span>
                {latest ? (
                  <span className="mt-auto flex items-baseline justify-between gap-3 border-t border-hairline pt-3 text-[0.76rem]">
                    <span className="min-w-0 truncate text-ink-2">Latest: {latest.name}</span>
                    <span className="shrink-0 text-faint">{formatDate(latest.releaseDate)}</span>
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
