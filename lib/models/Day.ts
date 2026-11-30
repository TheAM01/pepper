import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** One workday, opened by punching in and closed by ending the day. */
const DaySchema = new Schema(
  {
    /** "YYYY-MM-DD" — local calendar date at the moment the day started. */
    date: { type: String, required: true, unique: true },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true },
);

export type DayDoc = InferSchemaType<typeof DaySchema>;

export const Day: Model<DayDoc> = (models.Day as Model<DayDoc>) || model<DayDoc>("Day", DaySchema);
