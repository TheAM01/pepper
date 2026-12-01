import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { TASK_BUCKETS, TASK_STATUSES, TASK_TYPES } from "@/types/api";

/**
 * A unit of work. Time spent is recorded separately as TimeEntry documents.
 * `bucket: "today"` tasks belong to one day (`dayId`). Ending the day moves
 * unfinished ones to the To do list (`bucket: "tomorrow"`), which is never
 * emptied automatically — each new day starts with a clean list.
 */
const TaskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    notes: { type: String, default: "" },
    type: { type: String, enum: TASK_TYPES, default: "task" },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", default: null },
    bucket: { type: String, enum: TASK_BUCKETS, default: "today", index: true },
    /** The day a "today" task is on; null while it sits in To do (or before a day starts). */
    dayId: { type: Schema.Types.ObjectId, ref: "Day", default: null, index: true },
    status: { type: String, enum: TASK_STATUSES, default: "open", index: true },
    dueAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    /**
     * "import" = auto-created from a punchclock import. Such tasks are removed
     * again once no punchclock entry references them (day deleted/replaced).
     */
    origin: { type: String, enum: ["manual", "import"], default: "manual", index: true },
  },
  { timestamps: true },
);

export type TaskDoc = InferSchemaType<typeof TaskSchema>;

export const Task: Model<TaskDoc> =
  (models.Task as Model<TaskDoc>) || model<TaskDoc>("Task", TaskSchema);
