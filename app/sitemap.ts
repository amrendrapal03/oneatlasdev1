import type { MetadataRoute } from "next";
import { arenaBenchmarks, DOMAIN_BENCHMARKS, INDEX_BENCHMARKS } from "@/lib/benchmarks";
import { getCatalog, listLabs, listModels, listProviders } from "@/lib/data";
import { labHref, modelHref, providerHref } from "@/lib/format";
import { BOARDS } from "@/lib/rankings";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(getCatalog().generatedAt);
  const url = (path: string) => `${site.url}${path}`;
  const models = listModels();
  return [
    { url: url("/"), lastModified, changeFrequency: "daily", priority: 1 },
    { url: url("/models"), lastModified, changeFrequency: "daily", priority: 0.9 },
    { url: url("/rankings"), lastModified, changeFrequency: "daily", priority: 0.9 },
    ...BOARDS.map((board) => ({ url: url(`/rankings/${board.key}`), lastModified, priority: 0.7 })),
    { url: url("/benchmarks"), lastModified, changeFrequency: "daily", priority: 0.9 },
    ...[...INDEX_BENCHMARKS, ...DOMAIN_BENCHMARKS, ...arenaBenchmarks(models)].map((bench) => ({ url: url(`/benchmarks/${bench.key}`), lastModified, priority: 0.6 })),
    { url: url("/labs"), lastModified, priority: 0.8 },
    ...listLabs().map((lab) => ({ url: url(labHref(lab.id)), lastModified, priority: 0.7 })),
    { url: url("/providers"), lastModified, priority: 0.8 },
    { url: url("/changelog"), lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: url("/compare"), lastModified, priority: 0.8 },
    { url: url("/docs"), lastModified, priority: 0.8 },
    ...listProviders().map((provider) => ({ url: url(providerHref(provider.id)), lastModified, priority: 0.5 })),
    ...models.map((model) => ({
      url: url(modelHref(model.id)),
      lastModified: model.lastUpdated ? new Date(`${model.lastUpdated}T00:00:00Z`) : lastModified,
      priority: 0.8,
    })),
  ];
}
