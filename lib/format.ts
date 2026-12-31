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
  return value.toFixed(digits);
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
  embedding: "Embedding",
  transcription: "Transcription",
  reranking: "Reranking",
  speech: "Speech",
  search: "Search",
  realtime: "Realtime",
  ocr: "OCR",
  decision: "Decision",
  decisions: "Decisions",
  guardrail: "Guardrail",
  vector_store: "Vector store",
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
  decision: "Decision",
  search: "Search",
  ocr: "OCR",
  audio: "Audio",
  extraction: "Extraction",
  guardrail: "Guardrail",
  vector_store: "Vector store",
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

/** Whole-dollar bills, shortened once they pass ten thousand. */
export function formatBill(value: number | null) {
  if (value === null) return "—";
  if (value === 0) return "Free";
  if (value < 1) return `$${value.toFixed(2)}`;
  if (value < 10_000) return `$${Math.round(value).toLocaleString("en-US")}`;
  if (value < 1_000_000) return `$${Number((value / 1_000).toFixed(value < 100_000 ? 1 : 0))}K`;
  return `$${Number((value / 1_000_000).toFixed(2))}M`;
}

/** Monthly bill for a volume in tokens, at 3 parts input to 1 part output. */
export function monthlyBill(input: number | null, output: number | null, tokens: number) {
  const blended = blendedPrice(input, output);
  return blended === null ? null : (blended * tokens) / 1_000_000;
}

/** Tidies names that arrive as identifiers: "Aws_Polly" reads as "AWS Polly". */
export function niceName(name: string) {
  return name
    .replaceAll("_", " ")
    .replace(/\bAi\b/g, "AI")
    .replace(/(\d)Ai\b/g, "$1AI")
    .replace(/\bAws\b/g, "AWS")
    .replace(/\bApi\b/g, "API");
}
