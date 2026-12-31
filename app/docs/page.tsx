import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { getCatalog } from "@/lib/data";

export const metadata: Metadata = {
  title: "API & SDK Documentation",
  description:
    "How to query the OneAtlas v1 JSON API, filter 5,358+ AI models, use self-hosted SVG logos, and install the TypeScript SDK.",
  alternates: { canonical: "/docs" },
};

export default function DocsPage() {
  const catalog = getCatalog();

  return (
    <section className="wrap py-8 space-y-8">
      <PageIntro
        title="Docs & API"
        description="Access OneAtlas model specifications, per-provider pricing, benchmarks, and self-hosted SVG icons via our v1 JSON API or TypeScript SDK."
        stats={[
          { value: catalog.models.length.toLocaleString(), label: "Models" },
          { value: catalog.labs.length.toLocaleString(), label: "Labs" },
          { value: catalog.providers.length.toLocaleString(), label: "Providers" },
        ]}
      />

      <div className="surface p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">OneAtlas v1 Endpoints</h2>
        <p className="text-sm text-muted">
          All endpoints return JSON with <code className="mono text-ink">Access-Control-Allow-Origin: *</code> and edge caching.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                <th className="py-2 pr-4">Endpoint</th>
                <th className="py-2">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /v1/manifest.json</td>
                <td className="py-2.5 text-muted">Catalog manifest with counts and endpoint URLs</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /v1/models.json</td>
                <td className="py-2.5 text-muted">Filterable &amp; paginated array of all {catalog.models.length.toLocaleString()} unique models</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /v1/directory.json</td>
                <td className="py-2.5 text-muted">Combined labs, providers, and keyed models map</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /v1/providers.json</td>
                <td className="py-2.5 text-muted">All {catalog.providers.length.toLocaleString()} providers with docs, env keys, and SVG URLs</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /v1/pricing.json</td>
                <td className="py-2.5 text-muted">Flat per-token pricing &amp; capability lookup table</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /v1/changelog.json</td>
                <td className="py-2.5 text-muted">Recent model releases, price updates, context changes, and deprecations</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /changelog.xml</td>
                <td className="py-2.5 text-muted">RSS 2.0 feed of catalog updates</td>
              </tr>
            </tbody>
          </table>
        </div>
        <pre className="overflow-x-auto rounded-lg bg-sunken p-4 text-xs mono text-ink">{`# Manifest
curl https://oneatlas.dev/v1/manifest.json

# Filter open-weights reasoning models with >= 128k context
curl "https://oneatlas.dev/v1/models.json?open_weights=true&reasoning=true&min_context=128000&limit=20"

# All providers
curl https://oneatlas.dev/v1/providers.json`}</pre>
      </div>

      <div className="surface p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">Query Filters (<code className="mono">/v1/models.json</code>)</h2>
        <ul className="grid gap-2 text-sm text-muted sm:grid-cols-2">
          <li><code className="mono text-ink">type</code> — e.g. <code className="mono">text</code>, <code className="mono">image,video</code>, or <code className="mono">all</code></li>
          <li><code className="mono text-ink">lab</code> — filter by lab (e.g. <code className="mono">openai</code>)</li>
          <li><code className="mono text-ink">provider</code> — filter by host (e.g. <code className="mono">openrouter</code>)</li>
          <li><code className="mono text-ink">open_weights=true</code> — open-weights models only</li>
          <li><code className="mono text-ink">reasoning=true</code> — reasoning-capable models</li>
          <li><code className="mono text-ink">tools=true</code> — tool-calling models</li>
          <li><code className="mono text-ink">vision=true</code> — models accepting image input</li>
          <li><code className="mono text-ink">min_context</code> — minimum context window tokens</li>
          <li><code className="mono text-ink">max_price</code> — max input price (USD per 1M tokens)</li>
          <li><code className="mono text-ink">q</code> / <code className="mono text-ink">limit</code> / <code className="mono text-ink">offset</code> — search &amp; pagination</li>
        </ul>
      </div>

      <div className="surface p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">Self-Hosted SVG Icons</h2>
        <p className="text-sm text-muted">
          All lab and provider SVG icons are served directly from OneAtlas as <code className="mono text-ink">image/svg+xml</code>:
        </p>
        <pre className="overflow-x-auto rounded-lg bg-sunken p-4 text-xs mono text-ink">{`curl https://oneatlas.dev/oneatlas/svg/anthropic.svg
curl https://oneatlas.dev/oneatlas/svg/openai.svg
curl https://oneatlas.dev/oneatlas/svg/deepseek.svg`}</pre>
      </div>

      <div className="surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-ink">TypeScript SDK (<code className="mono">oneatlas-models</code>)</h2>
          <a
            href="https://www.npmjs.com/package/oneatlas-models"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs mono text-muted hover:text-ink underline"
          >
            npmjs.com/package/oneatlas-models
          </a>
        </div>
        <pre className="overflow-x-auto rounded-lg bg-sunken p-4 text-xs mono text-ink">{`npm install oneatlas-models`}</pre>
        <pre className="overflow-x-auto rounded-lg bg-sunken p-4 text-xs mono text-ink">{`import { createClient } from "oneatlas-models";

const client = createClient("https://oneatlas.dev");

const { total, data } = await client.listModels({
  open_weights: true,
  reasoning: true,
  min_context: 128000,
  limit: 20,
});

const gpt5 = await client.getModel("openai/gpt-5");
const logo = client.getLabLogoUrl("openai");`}</pre>
      </div>

      <div className="surface p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">Sample JSON Response</h2>
        <p className="text-sm text-muted">
          Example response from <code className="mono text-ink">GET /v1/models/openai/gpt-5.json</code>:
        </p>
        <pre className="overflow-x-auto rounded-lg bg-sunken p-4 text-xs mono text-ink">{`{
  "id": "openai/gpt-5",
  "name": "GPT-5",
  "lab": "openai",
  "type": "chat",
  "open_weights": false,
  "reasoning": true,
  "tool_call": true,
  "limit": { "context": 400000, "input": 272000, "output": 128000 },
  "cost": { "input": 1.25, "output": 10.0, "cacheRead": 0.125 },
  "modalities": { "input": ["text", "image"], "output": ["text"] },
  "providers": ["openai", "azure", "openrouter"]
}`}</pre>
      </div>

      <div className="surface p-6 space-y-3">
        <h2 className="text-lg font-semibold text-ink">Rate Limits, Caching &amp; License</h2>
        <ul className="space-y-2 text-sm text-muted list-disc pl-5">
          <li>
            <strong className="text-ink">Rate Limits &amp; Auth:</strong> All <code className="mono text-ink">/v1/*</code>,{" "}
            <code className="mono text-ink">/api.json</code>, and <code className="mono text-ink">/models.json</code> endpoints are public, require zero authentication, and are cached at the Cloudflare edge (<code className="mono text-ink">public, max-age=3600</code>). No API key or rate-limit quota applies to normal reads.
          </li>
          <li>
            <strong className="text-ink">Update Frequency:</strong> Catalog pricing, limits, and new releases are refreshed continuously via automated validation pipelines and community pull requests.
          </li>
          <li>
            <strong className="text-ink">Data License:</strong> All catalog JSON datasets, SVG icons, and SDK source code are open source under the <strong className="text-ink">MIT License</strong>.
          </li>
        </ul>
      </div>

      <div className="surface p-6 space-y-3">
        <h2 className="text-lg font-semibold text-ink">Open-Source Verification &amp; Contributing</h2>
        <p className="text-sm text-muted">
          All catalog data is stored in <code className="mono text-ink">data/catalog.json</code> and{" "}
          <code className="mono text-ink">data/offerings.json</code>. Every pull request runs{" "}
          <code className="mono text-ink">npm run validate</code> to verify schema integrity, unique IDs, non-negative pricing, and logo assets.
        </p>
      </div>
    </section>
  );
}
