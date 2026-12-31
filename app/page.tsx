import { Board } from "@/components/board";
import { CatalogSize, Costs, ForDevelopers, LabsAndNew, OpenOrClosed, Questions, Requirements, Roles, Savings, Scores, UseCases } from "@/components/home-sections";
import { JsonLd } from "@/components/page-intro";
import { listModels } from "@/lib/data";
import { modelHref } from "@/lib/format";
import { packRows } from "@/lib/pack";
import { boardModels } from "@/lib/pick-data";
import { site } from "@/lib/site";

export default function Home() {
  const models = listModels();
  return (
    <>
      <Board packed={packRows(boardModels())} />
      <Roles />
      <UseCases />
      <Costs />
      <Savings />
      <OpenOrClosed />
      <Scores />
      <Requirements />
      <LabsAndNew />
      <CatalogSize />
      <Questions />
      <ForDevelopers />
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
