# `@oneatlas/models`

Type-safe TypeScript SDK for querying the OneAtlas AI models, providers, pricing, and benchmarks API (**5,828+ models** across **470+ providers**).

## Install

```bash
npm install @oneatlas/models
```

## Usage

```ts
import { createClient } from "@oneatlas/models";

const client = createClient("https://oneatlas.dev");

// Filter open-weights reasoning models with >= 128k context
const { total, data } = await client.listModels({
  open_weights: true,
  reasoning: true,
  min_context: 128000,
  limit: 20,
});

// Get a single model
const gpt5 = await client.getModel("openai/gpt-5");

// Self-hosted SVG logo URLs
const providerLogo = client.getProviderLogoUrl("anthropic");
const labLogo = client.getLabLogoUrl("openai");
```
