import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const BreakSchema = new Schema(
  {
    dayId: { type: Schema.Types.ObjectId, ref: "Day", required: true, index: true },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, default: null, index: true },
    /** Task that was running when the break began; resumed on "Back". */
    resumeTaskId: { type: Schema.Types.ObjectId, ref: "Task", default: null },
  },
  { timestamps: true },
);

export type BreakDoc = InferSchemaType<typeof BreakSchema>;

export const Break: Model<BreakDoc> =
  (models.Break as Model<BreakDoc>) || model<BreakDoc>("Break", BreakSchema);
