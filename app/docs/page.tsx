import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CodeBlock } from "@/components/code-block";
import { Icon } from "@/components/icons";
import { PageIntro } from "@/components/page-intro";
import { SectionNav } from "@/components/section-nav";
import { getCatalog } from "@/lib/data";

export const metadata: Metadata = {
  title: "API & SDK Documentation",
  description:
    "How to query the OneAtlas v1 JSON API, filter 5,300+ AI models, use self-hosted SVG logos, and install the TypeScript SDK.",
  alternates: { canonical: "/docs" },
};

const SECTIONS = [
  { id: "endpoints", label: "Endpoints" },
  { id: "filters", label: "Filters" },
  { id: "icons", label: "Icons" },
  { id: "sdk", label: "TypeScript SDK" },
  { id: "response", label: "Response" },
  { id: "usage", label: "Limits and license" },
  { id: "contributing", label: "Contributing" },
];

const FILTERS: [name: string, text: string, example: string][] = [
  ["type", "Model type. Use a comma for several, or all.", "image,video"],
  ["lab", "Lab that made the model.", "openai"],
  ["provider", "Provider that serves it.", "openrouter"],
  ["open_weights", "Open-weights models only.", "true"],
  ["reasoning", "Models that can reason.", "true"],
  ["tools", "Models that can call tools.", "true"],
  ["structured_output", "Models that return structured JSON.", "true"],
  ["vision", "Models that accept images.", "true"],
  ["min_context", "Smallest context window, in tokens.", "128000"],
  ["max_price", "Highest input price, in USD per 1M tokens.", "1.0"],
  ["q", "Search names, IDs, and descriptions.", "deepseek"],
  ["limit, offset", "Page through the results.", "50, 0"],
];

export default function DocsPage() {
  const catalog = getCatalog();
  const n = (value: number) => value.toLocaleString("en-US");
  const endpoints: [path: string, text: string][] = [
    ["/v1/manifest.json", "Catalog counts and endpoint URLs"],
    ["/v1/models.json", `All ${n(catalog.models.length)} unique models, with filters and paging`],
    ["/v1/directory.json", "Labs, providers, and a map of models by ID"],
    ["/v1/providers.json", `All ${n(catalog.providers.length)} providers with docs, env keys, and SVG URLs`],
    ["/v1/pricing.json", "Flat lookup table of per-token prices and capabilities"],
    ["/v1/changelog.json", "Recent releases, price updates, context changes, and deprecations"],
    ["/changelog.xml", "The same updates as an RSS 2.0 feed"],
  ];

  return (
    <div className="wrap">
      <PageIntro
        title="API and SDK"
        description="Model specs, prices from every provider, benchmarks, and logos as plain JSON. No key, no sign-up."
        stats={[
          { value: n(catalog.models.length), label: "Models" },
          { value: n(catalog.labs.length), label: "Labs" },
          { value: n(catalog.providers.length), label: "Providers" },
        ]}
      />
      <div className="-mt-6">
        <SectionNav items={SECTIONS} />
      </div>

      <DocSection
        id="endpoints"
        title="Endpoints"
        intro={
          <>
            Every JSON endpoint is served with <Code>Access-Control-Allow-Origin: *</Code> and is cached at the edge, so you can call it straight from a browser.
          </>
        }
        code={
          <CodeBlock
            label="Terminal"
            code={`# Manifest
curl https://oneatlas.dev/v1/manifest.json

# Open-weights reasoning models with 128k context or more
curl "https://oneatlas.dev/v1/models.json?open_weights=true&reasoning=true&min_context=128000&limit=20"

# All providers
curl https://oneatlas.dev/v1/providers.json`}
          />
        }
      >
        <ul className="border-t border-hairline">
          {endpoints.map(([path, text]) => (
            <li key={path} className="border-b border-hairline">
              <a href={path} className="group flex items-center gap-3 py-2.5 hover:bg-hover">
                <span className="badge" >GET</span>
                <span className="min-w-0 flex-1">
                  <code className="code block truncate font-medium">{path}</code>
                  <span className="block text-muted">{text}</span>
                </span>
                <Icon name="external" size={14} className="text-faint group-hover:text-link" />
              </a>
            </li>
          ))}
        </ul>
      </DocSection>

      <DocSection
        id="filters"
        title="Filters"
        intro={
          <>
            Add these to <Code>/v1/models.json</Code> and combine them freely.
          </>
        }
        code={<CodeBlock label="Find a DeepSeek model under $1" code={`curl "https://oneatlas.dev/v1/models.json?q=deepseek&max_price=1.0&limit=50&offset=0"`} />}
      >
        <dl className="border-t border-hairline">
          {FILTERS.map(([name, text, example]) => (
            <div key={name} className="grid gap-x-4 gap-y-0.5 border-b border-hairline py-2.5 sm:grid-cols-[10.5rem_minmax(0,1fr)_auto]">
              <dt>
                <code className="code font-medium">{name}</code>
              </dt>
              <dd className="text-ink-2">{text}</dd>
              <dd className="code text-muted">{example}</dd>
            </div>
          ))}
        </dl>
      </DocSection>

      <DocSection
        id="icons"
        title="Icons"
        intro={
          <>
            Every lab and provider logo is served from OneAtlas as <Code>image/svg+xml</Code>. Use the lab or provider ID as the file name.
          </>
        }
        code={
          <CodeBlock
            label="Terminal"
            code={`curl https://oneatlas.dev/oneatlas/svg/anthropic.svg
curl https://oneatlas.dev/oneatlas/svg/openai.svg
curl https://oneatlas.dev/oneatlas/svg/deepseek.svg`}
          />
        }
      />

      <DocSection
        id="sdk"
        title="TypeScript SDK"
        intro={
          <>
            <Code>oneatlas-models</Code> wraps the same endpoints with full types.{" "}
            <a href="https://www.npmjs.com/package/oneatlas-models" target="_blank" rel="noopener noreferrer" className="link">
              View it on npm
            </a>
          </>
        }
        code={
          <>
            <CodeBlock label="Install" code="npm install oneatlas-models" />
            <CodeBlock
              label="TypeScript"
              code={`import { createClient } from "oneatlas-models";

const client = createClient("https://oneatlas.dev");

const { total, data } = await client.listModels({
  open_weights: true,
  reasoning: true,
  min_context: 128000,
  limit: 20,
});

const gpt5 = await client.getModel("openai/gpt-5");
const logo = client.getLabLogoUrl("openai");`}
            />
          </>
        }
      />

      <DocSection
        id="response"
        title="Sample response"
        intro={
          <>
            One entry in the <Code>data</Code> list of <Code>/v1/models.json</Code>. Prices are in USD per 1M tokens, and limits are in tokens.
          </>
        }
        code={
          <CodeBlock
            label="JSON"
            code={`{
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
}`}
          />
        }
      />

      <DocSection id="usage" title="Limits and license" intro="Free to call and free to reuse." code={null}>
        <dl className="border-t border-hairline">
          {[
            ["Rate limits and keys", <>All <Code>/v1/*</Code> endpoints are public and cached at the Cloudflare edge (<Code>public, max-age=3600</Code>). Normal reads need no API key and have no quota.</>],
            ["Updates", "Prices, limits, and new releases are refreshed continuously by automated checks and community pull requests."],
            ["License", "The catalog data, SVG icons, and SDK source are open source under the MIT License."],
          ].map(([term, text]) => (
            <div key={String(term)} className="border-b border-hairline py-3.5">
              <dt className="font-medium">{term}</dt>
              <dd className="mt-1 leading-relaxed text-ink-2">{text}</dd>
            </div>
          ))}
        </dl>
      </DocSection>

      <DocSection
        id="contributing"
        title="Contributing"
        intro={
          <>
            The catalog is open source and lives in <Code>data/catalog.json</Code> and <Code>data/offerings.json</Code>. Every pull request runs a check for schema integrity, unique IDs, non-negative prices, and logo files.
          </>
        }
        code={<CodeBlock label="Run the same check locally" code="npm run validate" />}
      />
    </div>
  );
}

function Code({ children }: { children: ReactNode }) {
  return <code className="bg-container px-1.5 py-0.5 font-mono text-[0.86em] text-ink">{children}</code>;
}

/** Explanation on the left, the code to copy on the right. */
function DocSection({ id, title, intro, children, code }: { id: string; title: string; intro: ReactNode; children?: ReactNode; code: ReactNode | null }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid gap-6 border-b border-hairline py-9 last:border-0 lg:grid-cols-2 lg:gap-14">
      <div>
        <h2 id={`${id}-title`} className="heading">
          {title}
        </h2>
        <p className="mt-2 mb-5 max-w-[38rem] text-ink-2">{intro}</p>
        {children}
      </div>
      {code ? <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-32 lg:self-start">{code}</div> : null}
    </section>
  );
}
