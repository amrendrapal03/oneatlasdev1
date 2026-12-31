# OneAtlas

**Every AI model, compared.**  
An open-source database and edge API of AI model specifications, pricing, context limits, capabilities, benchmarks, and self-hosted SVG icons—tracking **5,358 unique models** across **348 labs** and **470 providers**.

🌐 **Live Directory:** [https://oneatlas.dev](https://oneatlas.dev)  
📖 **API Docs:** [https://oneatlas.dev/docs](https://oneatlas.dev/docs)  
⚖️ **Compare Models:** [https://oneatlas.dev/compare](https://oneatlas.dev/compare)  
📦 **npm SDK:** [oneatlas-models](https://www.npmjs.com/package/oneatlas-models)

---

## Overview

- **Unified Catalog (`5,358` Models):** Provider-agnostic model specifications, context/output windows, modalities, and capabilities.
- **Per-Provider Pricing & Offerings:** Side-by-side input/output token pricing and cache read/write rates across `470` providers.
- **Benchmarks & Rankings:** Intelligence, Coding, Agentic, SWE-Bench, Terminal-Bench, GPQA, and domain benchmark comparisons.
- **Zero-Auth Edge JSON API:** Fast, CORS-enabled `/v1/*` JSON endpoints with edge filtering and pagination.

---

## API (`v1`)

All endpoints return `application/json` with `Access-Control-Allow-Origin: *` and `Cache-Control: public, max-age=300, stale-while-revalidate=86400`.

| Endpoint | Description |
| :--- | :--- |
| `GET /v1/manifest.json` | Lightweight manifest with catalog counts and endpoint URLs |
| `GET /v1/models.json` | Array of all unique models with filtering and pagination |
| `GET /v1/directory.json` | Combined `labs`, `providers`, and keyed `models` map |
| `GET /v1/providers.json` | All providers with documentation URLs, env keys, and SVG URLs |
| `GET /v1/pricing.json` | Flat per-token pricing & capability lookup table |
| `GET /oneatlas/svg/{id}.svg` | Self-hosted lab/provider SVG icon (`image/svg+xml`) |

### Query Parameters (`/v1/models.json`)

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
| `limit` / `offset` | `limit=50&offset=0` | Pagination |

### Examples

```bash
# Catalog manifest
curl https://oneatlas.dev/v1/manifest.json

# Open-weights reasoning models with >= 128k context
curl "https://oneatlas.dev/v1/models.json?open_weights=true&reasoning=true&min_context=128000&limit=20"

# Self-hosted SVG icon
curl https://oneatlas.dev/oneatlas/svg/anthropic.svg
```

---

## TypeScript SDK (`oneatlas-models`)

Install the published type-safe SDK from [npm](https://www.npmjs.com/package/oneatlas-models) (`packages/sdk/`):

```bash
npm install oneatlas-models
```

```ts
import { createClient } from "oneatlas-models";

const client = createClient("https://oneatlas.dev");

const { total, data } = await client.listModels({
  open_weights: true,
  reasoning: true,
  min_context: 128000,
  limit: 20,
});

const gpt5 = await client.getModel("openai/gpt-5");
const logo = client.getLabLogoUrl("openai");
```

---

## Repository Structure

```text
├── app/                 # Next.js App Router pages (Models, Rankings, Benchmarks, Labs, Providers, Compare, Docs)
├── components/          # UI components and tables
├── data/                # Unified model catalog (catalog.json) and provider offerings (offerings.json)
├── functions/           # Edge API query filtering and SVG routing
├── packages/sdk/        # TypeScript SDK (oneatlas-models)
├── public/logos/        # Self-hosted SVG icons for labs and providers
└── scripts/             # API build and validation scripts
```

---

## Contributing & Local Development

```bash
git clone https://github.com/amrendrapal03/oneatlasdev1.git
cd oneatlasdev1
npm install
npm run validate
npm run build:api
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to preview locally. Pull requests for new models, updated pricing, or benchmark additions are welcome.

## License

MIT — open-source AI model catalog and API.
