import "server-only";
import { Note } from "@/lib/models";

const KEY = "scratchpad";

export async function getNote(): Promise<string> {
  const doc = await Note.findOne({ key: KEY }).lean();
  return doc?.content ?? "";
}

export async function saveNote(content: string): Promise<string> {
  const doc = await Note.findOneAndUpdate(
    { key: KEY },
    { $set: { content } },
    { upsert: true, returnDocument: "after", lean: true },
  );
  return doc!.content;
}
