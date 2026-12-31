import type { Metadata } from "next";
import { ModelFallbackView } from "@/components/model-fallback";

export const metadata: Metadata = {
  title: "Model details",
  description: "AI model specifications, pricing, context limits, capabilities, and providers.",
};

export default function ModelFallbackPage() {
  return <ModelFallbackView />;
}
