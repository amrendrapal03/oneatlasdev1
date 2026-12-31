import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { RankingsView } from "@/components/rankings-view";
import { BOARDS, getBoard } from "@/lib/rankings";

type Params = { board: string };

export const dynamicParams = false;

export function generateStaticParams() {
  return BOARDS.map((board) => ({ board: board.key }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const board = getBoard((await params).board);
  if (!board) return { title: "Ranking not found" };
  return {
    title: `${board.title}: AI model rankings`,
    description: board.description,
    alternates: { canonical: board.key === "reach" ? "/rankings" : `/rankings/${board.key}` },
  };
}

export default async function BoardPage({ params }: { params: Promise<Params> }) {
  const key = (await params).board;
  if (key === "reach") permanentRedirect("/rankings");
  const board = getBoard(key);
  if (!board) notFound();
  return <RankingsView board={board} />;
}
