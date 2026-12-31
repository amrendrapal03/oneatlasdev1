import { listModels } from "@/lib/data";
import { toRankRow } from "@/lib/leaders";
import { BOARDS, formatBoardValue, getBoard, rankCached } from "@/lib/rankings";

export const dynamic = "force-static";

export function generateStaticParams() {
  return BOARDS.map((board) => ({ board: `${board.key}.json` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ board: string }> }) {
  const key = (await params).board.replace(/\.json$/, "");
  const board = getBoard(key);
  if (!board) return Response.json([], { status: 404 });
  const ranked = rankCached(listModels(), board);
  const show = (value: number) => formatBoardValue(board.format, value);
  return Response.json(ranked.map((row) => toRankRow(row.model, row.rank, row.value, show(row.value))));
}
