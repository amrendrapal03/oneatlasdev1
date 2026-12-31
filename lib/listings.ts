import type { Offering } from "@/lib/types";

/** Model pages built ahead of time. The host caps the number of files, so the rest are drawn in the browser. */
export const PREBUILT = 1800;

/* Provider listings for the models beyond that cap, packed as arrays to keep the file small. */

type Packed = [provider: string, model: string, limits: (number | null)[], cost: (number | null)[], flags: (0 | 1 | null)[], updated: string | null];
export type ListingFile = Record<string, Packed[]>;
export type Listing = Pick<Offering, "providerId" | "modelId" | "context" | "inputLimit" | "outputLimit" | "cost" | "reasoning" | "toolCall" | "structuredOutput" | "temperature" | "lastUpdated">;

const bit = (value: boolean | null) => (value === null ? null : value ? 1 : 0);
const flag = (value: 0 | 1 | null) => (value === null ? null : value === 1);

export function pack(item: Offering): Packed {
  const { cost } = item;
  return [
    item.providerId,
    item.modelId,
    [item.context, item.inputLimit, item.outputLimit],
    [cost.input, cost.output, cost.reasoning, cost.cacheRead, cost.cacheWrite, cost.inputAudio, cost.outputAudio],
    [bit(item.reasoning), bit(item.toolCall), bit(item.structuredOutput), bit(item.temperature)],
    item.lastUpdated,
  ];
}

export function unpack([providerId, modelId, limits, cost, flags, lastUpdated]: Packed): Listing {
  return {
    providerId,
    modelId,
    context: limits[0],
    inputLimit: limits[1],
    outputLimit: limits[2],
    cost: { input: cost[0], output: cost[1], reasoning: cost[2], cacheRead: cost[3], cacheWrite: cost[4], inputAudio: cost[5], outputAudio: cost[6] },
    reasoning: flag(flags[0]),
    toolCall: flag(flags[1]),
    structuredOutput: flag(flags[2]),
    temperature: flag(flags[3]),
    lastUpdated,
  };
}
