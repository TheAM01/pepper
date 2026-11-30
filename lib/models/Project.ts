import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const ProjectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    /** Short code such as "PL" or "IT4L"; matched against imported task titles. */
    code: { type: String, required: true, trim: true, unique: true },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type ProjectDoc = InferSchemaType<typeof ProjectSchema>;

export const Project: Model<ProjectDoc> =
  (models.Project as Model<ProjectDoc>) || model<ProjectDoc>("Project", ProjectSchema);
