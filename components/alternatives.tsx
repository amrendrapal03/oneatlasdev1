"use client";

import Link from "@/components/link";
import { useMemo, useState } from "react";
import { FrontierChart } from "@/components/frontier-chart";
import { VolumeControl } from "@/components/volume-control";
import { formatBill, modelHref } from "@/lib/format";
import { unpackRows, type Packed } from "@/lib/pack";
import type { ChartModel } from "@/lib/slim";
import type { Job, PickModel } from "@/lib/picks";
import { scoreText, type Alternative } from "@/lib/verdict";
import { useVolume } from "@/lib/workload";

/** One model beside the models worth weighing it against, as a table and on the chart. */
export function Alternatives({ subject, alternatives, job, field }: { subject: PickModel; alternatives: Alternative[]; job: Job; field: Packed<ChartModel> }) {
  const volume = useVolume();
  const models = useMemo(() => unpackRows(field), [field]);
  const [active, setActive] = useState<string | null>(null);
  const bill = (model: PickModel) => formatBill((model.blended * volume) / 1_000_000);
  return (
    <div className="grid bg-surface xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="min-w-0 px-4 py-2">
        <div className="flex justify-end">
          <VolumeControl />
        </div>
        <table className="plain">
          <thead>
            <tr>
              <th>Model</th>
              <th className="r">{job.elo ? "Elo" : "Score"}</th>
              <th className="r">A month</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="font-semibold">{subject.name}</td>
              <td className="r font-semibold">{scoreText(subject.scores[job.metric], job.elo)}</td>
              <td className="r font-semibold">{bill(subject)}</td>
            </tr>
            {alternatives.map((item) => (
              <tr key={item.model.id} onMouseEnter={() => setActive(item.model.id)} onMouseLeave={() => setActive(null)}>
                <td>
                  <Link href={modelHref(item.model.id)} prefetch={false} className="font-medium hover:text-primary">
                    {item.model.name}
                  </Link>{" "}
                  <span className="text-[0.8125rem] font-semibold text-accent">{item.title}</span>
                  <span className="block text-[0.8125rem] text-muted">{item.note}</span>
                </td>
                <td className="r">{scoreText(item.model.scores[job.metric], job.elo)}</td>
                <td className="r">{bill(item.model)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex min-w-0 flex-col border-hairline px-4 py-3 max-xl:border-t xl:border-l">
        <p className="text-[0.8125rem] text-muted">{job.test} against cost a month</p>
        <FrontierChart models={models} job={job} volume={volume} featured={[subject.id, ...alternatives.slice(0, 2).map((item) => item.model.id)]} active={active} onActive={setActive} className="mt-1 h-64 xl:h-auto xl:min-h-60 xl:flex-1" />
      </div>
    </div>
  );
}
