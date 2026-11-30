import "server-only";
import { Settings } from "@/lib/models";
import type { SettingsUpdate } from "@/lib/validation/schemas";
import type { SettingsDTO } from "@/types/api";
import { toSettingsDTO } from "./mappers";

const KEY = "default";

/** Returns the settings singleton, creating it with defaults on first use. */
export async function getSettings(): Promise<SettingsDTO> {
  const doc = await Settings.findOneAndUpdate(
    { key: KEY },
    { $setOnInsert: { key: KEY } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, lean: true },
  );
  return toSettingsDTO(doc!);
}

export async function updateSettings(patch: SettingsUpdate): Promise<SettingsDTO> {
  const doc = await Settings.findOneAndUpdate(
    { key: KEY },
    { $set: patch },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true, lean: true },
  );
  return toSettingsDTO(doc!);
}
