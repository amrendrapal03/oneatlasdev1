import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { ChangelogView, type ChangelogEntry } from "@/components/changelog-view";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = {
  title: "Model Changelog",
  description:
    "Daily automated feed of new AI model releases, official pricing updates, context window changes, and deprecations.",
  alternates: { canonical: "/changelog" },
};

function readChangelog(): ChangelogEntry[] {
  const file = path.join(process.cwd(), "data", "changelog.json");
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, "utf8")) as ChangelogEntry[];
}

export default function ChangelogPage() {
  const entries = readChangelog();

  return (
    <section className="wrap py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <PageIntro
          title="Model Changelog"
          description="Automated daily feed of official model releases, pricing updates, context changes, and deprecations."
        />
        <div className="flex items-center gap-2 shrink-0 text-xs mono">
          <a
            href="/v1/changelog.json"
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-muted hover:text-ink"
          >
            JSON Feed
          </a>
          <a
            href="/changelog.xml"
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-muted hover:text-ink"
          >
            RSS Feed
          </a>
        </div>
      </div>
      <ChangelogView entries={entries} />
    </section>
  );
}
