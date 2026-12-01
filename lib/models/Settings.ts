import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { HOUR_CYCLES, SCHEDULE_ZONES, THEMES } from "@/types/api";

/** Singleton document holding all user preferences. */
const SettingsSchema = new Schema(
  {
    key: { type: String, default: "default", unique: true },
    localTimeZone: { type: String, default: "Asia/Karachi" },
    localLabel: { type: String, default: "PKT" },
    workTimeZone: { type: String, default: "America/Chicago" },
    workLabel: { type: String, default: "" },
    scheduleZone: { type: String, enum: SCHEDULE_ZONES, default: "local" },
    dayStart: { type: String, default: "18:00" },
    dayEnd: { type: String, default: "03:00" },
    optimalWorkMinutes: { type: Number, default: 480 },
    optimalBreakMinutes: { type: Number, default: 60 },
    clockEntries: { type: Number, default: 3 },
    payday: { type: Number, default: 1 },
    paymentDay: { type: Number, default: 5 },
    hourCycle: { type: String, enum: HOUR_CYCLES, default: "24" },
    theme: { type: String, enum: THEMES, default: "system" },
    autoResumeAfterBreak: { type: Boolean, default: true },
    /** Task created and started automatically on Start day; empty turns it off. */
    startDayTask: { type: String, default: "Dev Team Scrum", trim: true },
  },
  { timestamps: true },
);

export type SettingsDoc = InferSchemaType<typeof SettingsSchema>;

export const Settings: Model<SettingsDoc> =
  (models.Settings as Model<SettingsDoc>) || model<SettingsDoc>("Settings", SettingsSchema);
