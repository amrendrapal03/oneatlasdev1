export interface ModelCost {
    input: number | null;
    output: number | null;
    reasoning?: number | null;
    cacheRead?: number | null;
    cacheWrite?: number | null;
    inputAudio?: number | null;
    outputAudio?: number | null;
}
export interface ApiModel {
    id: string;
    name: string;
    lab: string;
    family: string | null;
    description: string | null;
    type: string;
    status: string;
    open_weights: boolean;
    reasoning: boolean;
    tool_call: boolean;
    structured_output: boolean | null;
    temperature: boolean | null;
    attachment: boolean;
    modalities: {
        input: string[];
        output: string[];
    };
    limit: {
        context: number | null;
        input: number | null;
        output: number | null;
    };
    cost: ModelCost;
    knowledge: string | null;
    release_date: string | null;
    last_updated: string | null;
    primary_provider: string;
    providers: string[];
    offering_count: number;
    lowest_input_price: number | null;
    benchmarks: {
        intelligence: number | null;
        coding: number | null;
        agentic: number | null;
        arena_elo: number | null;
    };
    logo_url: string;
    lab_logo_url?: string;
    svg_url: string;
    url: string;
}
export interface ApiProvider {
    id: string;
    name: string;
    doc: string | null;
    npm: string | null;
    env: string[];
    api: string | null;
    logo_url: string;
    svg_url: string;
    model_count: number;
    lab_count: number;
}
export interface ApiCatalogResponse {
    version: string;
    generatedAt: string;
    total_models: number;
    total_providers: number;
    total_labs: number;
    providers: Record<string, ApiProvider>;
    models: Record<string, ApiModel>;
}
export interface ModelsListResponse {
    version: string;
    generatedAt: string;
    total: number;
    limit?: number;
    offset?: number;
    count?: number;
    data: ApiModel[];
}
export interface ModelFilter {
    type?: string;
    lab?: string;
    provider?: string;
    open_weights?: boolean;
    reasoning?: boolean;
    tools?: boolean;
    structured_output?: boolean;
    vision?: boolean;
    min_context?: number;
    max_price?: number;
    q?: string;
    limit?: number;
    offset?: number;
}
