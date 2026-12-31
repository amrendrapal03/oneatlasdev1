import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { ChangelogView, type ChangelogEntry } from "@/components/changelog-view";
import { PageIntro } from "@/components/page-intro";
import { labsOf } from "@/lib/data";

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
    <div className="wrap">
      <PageIntro
        title="Changelog"
        description={
          <>
            New models, price changes, context changes, and retirements, checked every day. Follow it as{" "}
            <a href="/changelog.xml" className="link">
              RSS
            </a>{" "}
            or{" "}
            <a href="/v1/changelog.json" className="link">
              JSON
            </a>
            .
          </>
        }
      />
      <div>
        <ChangelogView entries={entries} labs={labsOf(entries.map((entry) => entry.lab))} />
      </div>
    </div>
  );
}
