/** Model records are split over this many small files, so a page loads only the few it needs. */
export const SHARDS = 256;

/** Which file a model lives in. The Cloudflare function has its own copy of this sum. */
export function shardOf(id: string) {
  let sum = 0;
  for (let at = 0; at < id.length; at++) sum = (sum * 31 + id.charCodeAt(at)) % 65_521;
  return (sum % SHARDS).toString(16).padStart(2, "0");
}

export const shardUrl = (id: string) => `/data/m/${shardOf(id)}.json`;
