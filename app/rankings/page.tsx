import type { Metadata } from "next";
import { RankingsView } from "@/components/rankings-view";
import { BOARDS } from "@/lib/rankings";

export const metadata: Metadata = {
  title: "AI model rankings",
  description: "Leaderboards for 1,000+ AI models: availability, intelligence, coding, agentic work, design, value, price, context, and release date.",
  alternates: { canonical: "/rankings" },
};

export default function RankingsPage() {
  return <RankingsView board={BOARDS[0]} />;
}
