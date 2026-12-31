import { listLabs, listModels, listProviders } from "@/lib/data";

export const dynamic = "force-static";

export function GET() {
  return Response.json({
    models: listModels().map((model) => [model.id, model.name, model.lab, model.providers.length, model.intelligence]),
    labs: listLabs().map((lab) => [lab.id, lab.name, lab.logo, lab.modelCount]),
    providers: listProviders().map((provider) => [provider.id, provider.name, provider.logo, provider.modelCount]),
  });
}
