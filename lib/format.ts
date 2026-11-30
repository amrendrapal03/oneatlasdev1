export function formatTokens(value: number | null) {
  if (value === null || value === 0) return "—";
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${Number(millions.toFixed(millions >= 10 ? 0 : 2))}M`;
  }
  if (value >= 1_000) return `${Math.round(value / 1_000)}K`;
  return String(value);
}

export function formatInteger(value: number | null) {
  return value === null ? "—" : value.toLocaleString("en-US");
}

/** Dollars per million tokens. */
export function formatPrice(value: number | null) {
  if (value === null) return "—";
  if (value === 0) return "Free";
  if (value < 0.01) return `$${Number(value.toPrecision(2))}`;
  if (value >= 100) return `$${Math.round(value)}`;
  return `$${value.toFixed(2)}`;
}

export function formatDate(iso: string | null) {
  if (!iso) return "—";
  const [year, month, day] = iso.split("-").map(Number);
  if (!month) return String(year);
  const date = new Date(Date.UTC(year, month - 1, day || 1));
  return date.toLocaleDateString("en-US", {
    month: "short",
    ...(day ? { day: "numeric" } : {}),
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatMonth(iso: string | null) {
  if (!iso) return "—";
  const [year, month] = iso.split("-").map(Number);
  if (!month) return String(year);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatScore(value: number | null, digits = 1) {
  if (value === null) return "—";
  return Number.isInteger(value) ? String(value) : value.toFixed(digits);
}

export function yesNo(value: boolean | null) {
  if (value === null) return "Unknown";
  return value ? "Yes" : "No";
}

export const MODALITY_LABEL: Record<string, string> = {
  text: "Text",
  image: "Image",
  audio: "Audio",
  video: "Video",
  pdf: "PDF",
  file: "File",
};

export function formatModalities(list: readonly string[]) {
  if (list.length === 0) return "—";
  return list.map((item) => MODALITY_LABEL[item] ?? item).join(", ");
}

export const TYPE_LABEL: Record<string, string> = {
  text: "Text",
  chat: "Text",
  image: "Image",
  video: "Video",
  speech: "Speech",
  transcription: "Transcription",
  embedding: "Embedding",
  reranking: "Reranking",
  realtime: "Realtime",
};

export function typeLabel(type: string) {
  return TYPE_LABEL[type] ?? type;
}

/** 3:1 input to output, the blend most price comparisons use. */
export function blendedPrice(input: number | null, output: number | null) {
  if (input === null || output === null) return null;
  return (input * 3 + output) / 4;
}

export function modelHref(id: string) {
  return `/models/${id}/`;
}

export function labHref(id: string) {
  return `/labs/${id}/`;
}

export function providerHref(id: string) {
  return `/providers/${id}/`;
}
