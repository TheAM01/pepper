import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Singleton scratchpad. */
const NoteSchema = new Schema(
  {
    key: { type: String, default: "scratchpad", unique: true },
    content: { type: String, default: "" },
  },
  { timestamps: true },
);

export type NoteDoc = InferSchemaType<typeof NoteSchema>;

export const Note: Model<NoteDoc> = (models.Note as Model<NoteDoc>) || model<NoteDoc>("Note", NoteSchema);
