export const DEFAULT_BASE_URL = "https://oneatlas.dev";
function buildQuery(filter) {
    if (!filter)
        return "";
    const qs = new URLSearchParams();
    if (filter.type)
        qs.set("type", filter.type);
    if (filter.lab)
        qs.set("lab", filter.lab);
    if (filter.provider)
        qs.set("provider", filter.provider);
    if (filter.open_weights)
        qs.set("open_weights", "true");
    if (filter.reasoning)
        qs.set("reasoning", "true");
    if (filter.tools)
        qs.set("tools", "true");
    if (filter.structured_output)
        qs.set("structured_output", "true");
    if (filter.vision)
        qs.set("vision", "true");
    if (filter.min_context !== undefined)
        qs.set("min_context", String(filter.min_context));
    if (filter.max_price !== undefined)
        qs.set("max_price", String(filter.max_price));
    if (filter.q)
        qs.set("q", filter.q);
    if (filter.limit !== undefined)
        qs.set("limit", String(filter.limit));
    if (filter.offset !== undefined)
        qs.set("offset", String(filter.offset));
    const str = qs.toString();
    return str ? `?${str}` : "";
}
export class OneAtlasClient {
    baseUrl;
    constructor(baseUrl = DEFAULT_BASE_URL) {
        this.baseUrl = baseUrl.replace(/\/+$/, "");
    }
    async getApiCatalog(filter) {
        const res = await fetch(`${this.baseUrl}/v1/directory.json${buildQuery(filter)}`);
        if (!res.ok)
            throw new Error(`OneAtlas /v1/directory.json failed: ${res.status}`);
        return res.json();
    }
    async listModels(filter) {
        const res = await fetch(`${this.baseUrl}/v1/models.json${buildQuery(filter)}`);
        if (!res.ok)
            throw new Error(`OneAtlas /v1/models.json failed: ${res.status}`);
        return res.json();
    }
    async getModel(id) {
        const { models } = await this.getApiCatalog();
        return models[id] ?? null;
    }
    async listProviders() {
        const res = await fetch(`${this.baseUrl}/v1/providers.json`);
        if (!res.ok)
            throw new Error(`OneAtlas /v1/providers.json failed: ${res.status}`);
        return res.json();
    }
    getProviderLogoUrl(providerId) {
        return `${this.baseUrl}/oneatlas/svg/${encodeURIComponent(providerId)}.svg`;
    }
    getLabLogoUrl(labId) {
        return `${this.baseUrl}/oneatlas/svg/${encodeURIComponent(labId)}.svg`;
    }
}
export function createClient(baseUrl = DEFAULT_BASE_URL) {
    return new OneAtlasClient(baseUrl);
}
