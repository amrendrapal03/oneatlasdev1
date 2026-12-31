import type { Metadata } from "next";
import { CompareView } from "@/components/compare-view";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = {
  title: "Compare AI models side by side",
  description: "Compare pricing, context windows, modalities, capabilities, and benchmark scores across AI models.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  return (
    <section className="wrap py-8 space-y-6">
      <PageIntro
        title="Compare Models"
        description="Select up to 4 AI models to compare pricing, context limits, capabilities, and benchmarks side by side."
      />
      <CompareView />
    </section>
  );
}
