# OneAtlas

**Every AI model, compared.**  
An open-source AI model directory, benchmark explorer, and edge-cached JSON API tracking **5,828 unique models** across **377 labs** and **470 providers**—built with Next.js and deployed statically on Cloudflare Pages.

---

## Highlights

- **5,828 Unique Models** — Deduplicated catalog combining `models.dev`, `OpenRouter`, and `LiteLLM` with pricing, context/output limits, modalities, and capabilities.
- **377 Labs & 470 Providers** — Side-by-side provider pricing, rankings, and self-hosted SVG logos.
- **Benchmarks & Rankings** — Intelligence, Coding, Agentic, and Design Arena ELO comparisons.
- **Production Edge API** — Zero-database static JSON endpoints with Cloudflare Pages Functions filtering, CORS (`*`), and edge caching.

---

## Public API

All endpoints return JSON with `Access-Control-Allow-Origin: *` and `Cache-Control: public, max-age=300, stale-while-revalidate=86400`.

| Endpoint | Description |
| :--- | :--- |
| `GET /index.json` | Lightweight manifest with catalog counts and endpoint URLs |
| `GET /api.json` | Full keyed catalog (`providers` + `models` map), filterable via query params |
| `GET /models.json` | Array of all **5,828** unique models with filtering and pagination |
| `GET /catalog.json` | Combined `labs` + `providers` + `models` catalog in one response |
| `GET /providers.json` | All **470** providers with documentation links, env keys, and logo URLs |
| `GET /logos/{provider}.svg` | Provider SVG logo (`image/svg+xml`) |
| `GET /logos/labs/{lab}.svg` | Lab SVG logo (`image/svg+xml`) |
| `GET /oneatlas/svg/{id}.svg` | Alias SVG endpoint (`image/svg+xml`) |

### Query Parameters (`/api.json` & `/models.json`)

| Parameter | Example | Description |
| :--- | :--- | :--- |
| `type` | `type=text` or `type=image,video` | Filter by model type (`all` for everything) |
| `lab` | `lab=openai` | Filter by originating lab |
| `provider` | `provider=openrouter` | Filter by hosting provider |
| `open_weights` | `open_weights=true` | Only open-weights models |
| `reasoning` | `reasoning=true` | Only models supporting reasoning |
| `tools` | `tools=true` | Only models supporting tool calling |
| `structured_output` | `structured_output=true` | Only models supporting structured JSON output |
| `vision` | `vision=true` | Only models accepting image input |
| `min_context` | `min_context=128000` | Minimum context window (tokens) |
| `max_price` | `max_price=1.0` | Maximum input price (USD per 1M tokens) |
| `q` | `q=deepseek` | Search across model ID, name, and description |
| `limit` / `offset` | `limit=50&offset=0` | Pagination (`/models.json` only) |

### Examples

```bash
# Lightweight catalog manifest
curl https://oneatlas.dev/index.json

# Open-weights reasoning models with >= 128k context
curl "https://oneatlas.dev/models.json?open_weights=true&reasoning=true&min_context=128000&limit=20"

# Keyed catalog filtered by lab
curl "https://oneatlas.dev/api.json?lab=anthropic"

# Provider SVG logo
curl https://oneatlas.dev/oneatlas/svg/openai.svg
```

```ts
const res = await fetch("https://oneatlas.dev/models.json?reasoning=true&max_price=2.0&limit=10");
const { total, data } = await res.json();
```

---

## Type-Safe SDK (`@oneatlas/models`)

Located in [`packages/sdk/`](./packages/sdk) — query the API with full TypeScript types:

```ts
import { createClient } from "@oneatlas/models";

const client = createClient("https://oneatlas.dev");
const { data } = await client.listModels({ reasoning: true, open_weights: true, limit: 20 });
const logo = client.getLabLogoUrl("openai");
```

---

## Project Structure

```text
├── app/                   # Next.js App Router pages (Models, Rankings, Benchmarks, Labs, Providers)
├── components/            # UI components (tables, filters, BrandLogo, detail views)
├── data/
│   ├── catalog.json       # Unified 5,828-model, 377-lab, 470-provider catalog
│   └── offerings.json     # Per-provider model offerings & pricing
├── functions/             # Cloudflare Pages Functions
│   ├── api.json.js        # Edge filtering for /api.json
│   ├── models.json.js     # Edge filtering & pagination for /models.json
│   └── [[path]].js        # RSC static routing & /oneatlas/svg/* rewrite
├── public/
│   ├── logos/             # Self-hosted SVG logos for all labs & providers
│   ├── api.json           # Generated static API catalog
│   ├── models.json        # Generated static models array
│   ├── providers.json     # Generated static providers array
│   └── index.json         # Generated manifest
└── scripts/
    └── build-api.mjs      # Generates public/*.json from data/catalog.json & data/offerings.json
```

---

## Local Development

```bash
npm install
npm run build:api   # Generates public/api.json, models.json, providers.json, index.json
npm run dev         # Starts Next.js dev server at http://localhost:3000
```

---

## Deploying to Cloudflare Pages

The project builds to a static `out/` directory (`wrangler.jsonc` → `pages_build_output_dir: "out"`) and stays under Cloudflare Pages' 20,000-file limit:

```bash
NEXT_EXPORT=true npm run build
npx wrangler pages deploy out --project-name=oneatlasdev1
```

Or connect this repository directly to **Cloudflare Pages** with:
- **Build command:** `NEXT_EXPORT=true npm run build`
- **Build output directory:** `out`
