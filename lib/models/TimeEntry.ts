import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** A contiguous stretch of time spent on a task — one punchclock line. */
const TimeEntrySchema = new Schema(
  {
    dayId: { type: Schema.Types.ObjectId, ref: "Day", required: true, index: true },
    taskId: { type: Schema.Types.ObjectId, ref: "Task", default: null, index: true },
    /** Overrides the task title in the punchclock (edits, deleted tasks). */
    label: { type: String, default: null },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true },
);

export type TimeEntryDoc = InferSchemaType<typeof TimeEntrySchema>;

export const TimeEntry: Model<TimeEntryDoc> =
  (models.TimeEntry as Model<TimeEntryDoc>) || model<TimeEntryDoc>("TimeEntry", TimeEntrySchema);
