import { packRows, type Packed } from "@/lib/pack";
import type { PickModel } from "@/lib/picks";

/** The few facts a chart plots and shows on hover. */
export type ChartModel = Pick<PickModel, "id" | "name" | "blended" | "scores"> & { lab: { name: string } };

export const slim = (field: readonly PickModel[]): Packed<ChartModel> => packRows(field.map(({ id, name, blended, scores, lab }) => ({ id, name, blended, scores, lab: { name: lab.name } })));
