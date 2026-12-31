export type Modality = "text" | "image" | "audio" | "video" | "pdf" | (string & {});

export type Cost = {
  input: number | null;
  output: number | null;
  reasoning: number | null;
  cacheRead: number | null;
  cacheWrite: number | null;
  inputAudio: number | null;
  outputAudio: number | null;
};

export type ArenaEntry = {
  category: string;
  elo: number | null;
  winRate: number | null;
  rank: number | null;
};

export type ModelMetadata = {
  id: string;
  name: string;
  description: string | null;
  created: string | null;
  tokenizer: string | null;
  instructType: string | null;
  modality: string | null;
  supportedParameters: string[];
  moderated: boolean | null;
  maxCompletion: number | null;
  contextLength: number | null;
  huggingFace: string | null;
  expiration: string | null;
  pricing: {
    prompt: number | null;
    completion: number | null;
    cacheRead: number | null;
    cacheWrite: number | null;
    reasoning: number | null;
    image: number | null;
    audio: number | null;
    webSearch: number | null;
  };
  aa: { intelligence: number | null; coding: number | null; agentic: number | null } | null;
  arena: ArenaEntry[];
  domains?: Record<string, number | null>;
  /** Which version of a public test a score comes from, and who published it. */
  evidence?: Record<string, { test: string; source: string | null; date: string | null }>;
  license?: string;
};

export type Model = {
  id: string;
  name: string;
  lab: string;
  family: string | null;
  description: string | null;
  type: string;
  status: string | null;
  attachment: boolean | null;
  reasoning: boolean | null;
  reasoningOptions: string[];
  toolCall: boolean | null;
  structuredOutput: boolean | null;
  temperature: boolean | null;
  interleaved: string | boolean | null;
  openWeights: boolean | null;
  input: Modality[];
  output: Modality[];
  context: number | null;
  inputLimit: number | null;
  outputLimit: number | null;
  cost: Cost;
  over200k: Cost | null;
  tiers: { size: number | null; input: number | null; output: number | null }[];
  modes: { name: string; input: number | null; output: number | null }[];
  knowledge: string | null;
  releaseDate: string | null;
  lastUpdated: string | null;
  primaryProvider: string;
  providers: string[];
  offeringCount: number;
  lowestInput: number | null;
  intelligence: number | null;
  coding: number | null;
  agentic: number | null;
  arenaElo: number | null;
  metadata: ModelMetadata | null;
};

export type Offering = {
  providerId: string;
  modelId: string;
  family: string | null;
  type: string;
  status: string | null;
  attachment: boolean | null;
  reasoning: boolean | null;
  reasoningOptions: string[];
  toolCall: boolean | null;
  structuredOutput: boolean | null;
  temperature: boolean | null;
  interleaved: string | boolean | null;
  openWeights: boolean | null;
  input: Modality[];
  output: Modality[];
  context: number | null;
  inputLimit: number | null;
  outputLimit: number | null;
  cost: Cost;
  over200k: Cost | null;
  tiers: { size: number | null; input: number | null; output: number | null }[];
  modes: { name: string; input: number | null; output: number | null }[];
  knowledge: string | null;
  releaseDate: string | null;
  lastUpdated: string | null;
};

export type Lab = {
  id: string;
  name: string;
  logo: boolean;
  modelCount: number;
  openCount: number;
  providerCount: number;
  latest: string | null;
};

export type Provider = {
  id: string;
  name: string;
  doc: string | null;
  npm: string | null;
  env: string[];
  api: string | null;
  logo: boolean;
  modelCount: number;
  labCount: number;
};

export type Catalog = {
  generatedAt: string;
  labs: Lab[];
  providers: Provider[];
  models: Model[];
};

/** A brand as the client sees it: enough to draw a logo tile. */
export type Brand = {
  id: string;
  name: string;
  logo: boolean;
  /** Named in a listing but missing from the provider list, so it has no page to link to. */
  unlisted?: boolean;
};

/** The slice of a model the directory table needs. */
export type ModelRow = Omit<
  Model,
  "description" | "metadata" | "tiers" | "modes" | "over200k" | "reasoningOptions" | "providers"
> & {
  providers: string[];
  providerCount: number;
  /** Has at least one published score. */
  tested: boolean;
  facts: Facts;
};

/** A model as the public API gives it. */
export type ApiRecord = {
  id: string;
  name: string;
  lab: string;
  family: string | null;
  description: string | null;
  type: string;
  status: string;
  open_weights: boolean | null;
  reasoning: boolean | null;
  tool_call: boolean | null;
  structured_output: boolean | null;
  temperature: boolean | null;
  attachment: boolean | null;
  modalities: { input: string[]; output: string[] };
  limit: { context: number | null; input: number | null; output: number | null };
  cost: Cost;
  benchmarks: Record<string, number | null | undefined>;
  primary_provider?: string;
  providers: string[];
  offering_count: number;
  release_date: string | null;
  last_updated: string | null;
  knowledge: string | null;
};

/** One provider's price for a model, in USD per 1M tokens. */
export type Listing = { provider: string; input: number; output: number; blended: number };

/** Worked out from the catalog and its listings. Unknown values are left out. */
export type Facts = {
  /** Published results, out of the tests the site tracks. */
  tests: number;
  domains?: Record<string, number>;
  /** Cheapest and dearest standard listings, when at least two exist. */
  low?: Listing;
  high?: Listing;
  /** Providers that publish a price. */
  priced?: number;
  /** Cheapest delayed (batch) price. */
  batch?: Listing;
  effort?: string[];
  retires?: string;
  moderated?: boolean;
  tokenizer?: string;
  huggingFace?: string;
  license?: string;
  webSearch?: number;
};
