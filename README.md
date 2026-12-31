# OneAtlas

**Every AI model, compared.**  
An open-source database and edge API of AI model specifications, pricing, context limits, capabilities, benchmarks, and self-hosted SVG logos—tracking **5,828 unique models** across **377 labs** and **470 providers**.

**Live Directory:** [https://oneatlas.dev](https://oneatlas.dev)  
**API Docs:** [https://oneatlas.dev/docs](https://oneatlas.dev/docs)

---

## Overview

- **Unified Catalog (`5,828` Models):** Provider-agnostic model metadata merged and deduplicated from `models.dev`, `OpenRouter`, and `LiteLLM`.
- **Per-Provider Pricing & Offerings:** Side-by-side input/output token pricing, cache read/write rates, context/output windows, and modalities across `470` providers.
- **Benchmarks & Rankings:** Intelligence Index, Coding & Agentic Index, and Design Arena ELO comparisons.
- **Zero-Auth Edge JSON API:** Fast, CORS-enabled JSON endpoints with edge filtering and pagination.

---

## API

All endpoints return `application/json` with `Access-Control-Allow-Origin: *` and `Cache-Control: public, max-age=300, stale-while-revalidate=86400`.

| Endpoint | Description |
| :--- | :--- |
| `GET /index.json` | Lightweight manifest with catalog counts and endpoint URLs |
| `GET /api.json` | Full keyed catalog (`providers` + `models` map), filterable via query params |
| `GET /models.json` | Array of all unique models with filtering and pagination |
| `GET /catalog.json` | Combined `labs`, `providers`, and `models` catalog in one response |
| `GET /providers.json` | All providers with documentation URLs, env keys, and logo URLs |
| `GET /logos/{provider}.svg` | Provider SVG logo (`image/svg+xml`) |
| `GET /logos/labs/{lab}.svg` | Lab SVG logo (`image/svg+xml`) |

### Query Parameters (`/api.json` & `/models.json`)

| Parameter | Example | Description |
| :--- | :--- | :--- |
| `type` | `type=text` or `type=image,video` | Filter by model type (`all` for every type) |
| `lab` | `lab=openai` | Filter by originating lab |
| `provider` | `provider=openrouter` | Filter by hosting provider |
| `open_weights` | `open_weights=true` | Only open-weights models |
| `reasoning` | `reasoning=true` | Only reasoning-capable models |
| `tools` | `tools=true` | Only models supporting tool calling |
| `structured_output` | `structured_output=true` | Only models supporting structured JSON output |
| `vision` | `vision=true` | Only models accepting image input |
| `min_context` | `min_context=128000` | Minimum context window (tokens) |
| `max_price` | `max_price=1.0` | Maximum input price (USD per 1M tokens) |
| `q` | `q=deepseek` | Search across model ID, name, and description |
| `limit` / `offset` | `limit=50&offset=0` | Pagination (`/models.json`) |

### Examples

```bash
# Lightweight catalog manifest
curl https://oneatlas.dev/index.json

# Open-weights reasoning models with >= 128k context
curl "https://oneatlas.dev/models.json?open_weights=true&reasoning=true&min_context=128000&limit=20"

# Keyed catalog filtered by lab
curl "https://oneatlas.dev/api.json?lab=anthropic"

# Self-hosted SVG logos
curl https://oneatlas.dev/logos/anthropic.svg
curl https://oneatlas.dev/logos/labs/openai.svg
```

---

## TypeScript SDK (`oneatlas-models`)

A type-safe client is available in [`packages/sdk/`](./packages/sdk) for querying OneAtlas from TypeScript and Node.js applications:

```bash
npm install oneatlas-models
```

```ts
import { createClient } from "oneatlas-models";

const client = createClient("https://oneatlas.dev");

// Filter models with full type safety
const { total, data } = await client.listModels({
  open_weights: true,
  reasoning: true,
  min_context: 128000,
  limit: 20,
});

// Fetch a single model by ID
const gpt5 = await client.getModel("openai/gpt-5");

// Resolve self-hosted SVG logo URLs
const providerLogo = client.getProviderLogoUrl("anthropic");
const labLogo = client.getLabLogoUrl("openai");
```

---

## Repository Structure

```text
├── app/                 # Next.js App Router pages (Models, Rankings, Benchmarks, Labs, Providers, Docs)
├── components/          # UI components and tables
├── data/                # Unified model catalog (catalog.json) and provider offerings (offerings.json)
├── functions/           # Edge API query filtering and SVG routing
├── packages/sdk/        # TypeScript SDK (@oneatlas/models)
├── public/logos/        # Self-hosted SVG logos for labs and providers
└── scripts/             # API build and data pipeline scripts
```

---

## Contributing & Local Development

```bash
git clone https://github.com/amrendrapal03/oneatlasdev1.git
cd oneatlasdev1
npm install
npm run build:api
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to preview locally. Pull requests for new models, updated pricing, or benchmark additions are welcome.

## License

MIT — built with open model data attributed to `models.dev`, `OpenRouter`, and `LiteLLM`.
