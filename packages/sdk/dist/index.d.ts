import type { ApiCatalogResponse, ApiModel, ApiProvider, ModelFilter, ModelsListResponse } from "./types.js";
export type { ApiCatalogResponse, ApiModel, ApiProvider, ModelCost, ModelFilter, ModelsListResponse, } from "./types.js";
export declare const DEFAULT_BASE_URL = "https://oneatlas.dev";
export declare class OneAtlasClient {
    readonly baseUrl: string;
    constructor(baseUrl?: string);
    getApiCatalog(filter?: ModelFilter): Promise<ApiCatalogResponse>;
    listModels(filter?: ModelFilter): Promise<ModelsListResponse>;
    getModel(id: string): Promise<ApiModel | null>;
    listProviders(): Promise<{
        total: number;
        data: ApiProvider[];
    }>;
    getProviderLogoUrl(providerId: string): string;
    getLabLogoUrl(labId: string): string;
}
export declare function createClient(baseUrl?: string): OneAtlasClient;
