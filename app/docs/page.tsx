import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { getCatalog } from "@/lib/data";

export const metadata: Metadata = {
  title: "API & SDK Documentation",
  description:
    "How to query the OneAtlas JSON API, filter 5,828+ AI models, use self-hosted SVG logos, and install the TypeScript SDK.",
  alternates: { canonical: "/docs" },
};

export default function DocsPage() {
  const catalog = getCatalog();

  return (
    <section className="wrap py-8 space-y-8">
      <PageIntro
        title="Docs & API"
        description="Access provider-agnostic model metadata, per-provider pricing, benchmarks, and self-hosted SVG logos via JSON endpoints or our TypeScript SDK."
        stats={[
          { value: catalog.models.length.toLocaleString(), label: "Models" },
          { value: catalog.labs.length.toLocaleString(), label: "Labs" },
          { value: catalog.providers.length.toLocaleString(), label: "Providers" },
        ]}
      />

      <div className="surface p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">JSON API Endpoints</h2>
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
                <td className="py-2.5 pr-4 mono text-ink">GET /index.json</td>
                <td className="py-2.5 text-muted">Lightweight manifest with catalog counts and endpoint URLs</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /api.json</td>
                <td className="py-2.5 text-muted">Full keyed catalog (providers + models map), supports edge filtering</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /models.json</td>
                <td className="py-2.5 text-muted">Filterable &amp; paginated array of all {catalog.models.length.toLocaleString()} unique models</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /catalog.json</td>
                <td className="py-2.5 text-muted">Combined labs, providers, and models in one response</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 mono text-ink">GET /providers.json</td>
                <td className="py-2.5 text-muted">All {catalog.providers.length.toLocaleString()} providers with docs, env keys, and logo URLs</td>
              </tr>
            </tbody>
          </table>
        </div>
        <pre className="overflow-x-auto rounded-lg bg-sunken p-4 text-xs mono text-ink">{`# Manifest
curl https://oneatlas.dev/index.json

# Filter open-weights reasoning models with >= 128k context
curl "https://oneatlas.dev/models.json?open_weights=true&reasoning=true&min_context=128000&limit=20"

# Keyed catalog for a specific lab
curl "https://oneatlas.dev/api.json?lab=anthropic"`}</pre>
      </div>

      <div className="surface p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">Query Filters</h2>
        <p className="text-sm text-muted">
          Supported on both <code className="mono text-ink">/api.json</code> and <code className="mono text-ink">/models.json</code>:
        </p>
        <ul className="grid gap-2 text-sm text-muted sm:grid-cols-2">
          <li><code className="mono text-ink">type</code> — e.g. <code className="mono">text</code>, <code className="mono">image,video</code>, or <code className="mono">all</code></li>
          <li><code className="mono text-ink">lab</code> — filter by author/lab (e.g. <code className="mono">openai</code>)</li>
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
        <h2 className="text-lg font-semibold text-ink">Self-Hosted SVG Logos</h2>
        <p className="text-sm text-muted">
          Provider and lab logos are served directly from OneAtlas as <code className="mono text-ink">image/svg+xml</code>:
        </p>
        <pre className="overflow-x-auto rounded-lg bg-sunken p-4 text-xs mono text-ink">{`curl https://oneatlas.dev/logos/anthropic.svg
curl https://oneatlas.dev/logos/labs/openai.svg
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
        <h2 className="text-lg font-semibold text-ink">Tool Integrations (OpenCode, Cline, Vercel AI SDK, LiteLLM)</h2>
        <p className="text-sm text-muted">
          Drop-in registry endpoints compatible with coding agents, gateways, and SDKs:
        </p>
        <pre className="overflow-x-auto rounded-lg bg-sunken p-4 text-xs mono text-ink">{`# OpenCode (models.dev-compatible provider-keyed catalog)
curl -o oneatlas-opencode.json https://oneatlas.dev/integrations/opencode.json
OPENCODE_MODELS_PATH="./oneatlas-opencode.json" opencode

# LiteLLM (drop-in model_prices_and_context_window.json)
curl -o model_prices.json https://oneatlas.dev/integrations/litellm.json

# Vercel AI SDK / Cline model lookup via OneAtlas SDK
import { createClient } from "oneatlas-models";
const client = createClient("https://oneatlas.dev");
const { data } = await client.listModels({ provider: "openrouter", tools: true });`}</pre>
      </div>

      <div className="surface p-6 space-y-3">
        <h2 className="text-lg font-semibold text-ink">Open-Source Verification &amp; Contributing</h2>
        <p className="text-sm text-muted">
          All catalog data is stored in <code className="mono text-ink">data/catalog.json</code> and{" "}
          <code className="mono text-ink">data/offerings.json</code>, sourced from <code className="mono">models.dev</code>,{" "}
          <code className="mono">OpenRouter</code>, and <code className="mono">LiteLLM</code>. Every pull request runs{" "}
          <code className="mono text-ink">npm run validate</code> to verify schema integrity, unique IDs, non-negative pricing, and logo assets.
        </p>
      </div>
    </section>
  );
}
