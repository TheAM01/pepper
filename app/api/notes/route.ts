import { parseBody, route } from "@/lib/http/route";
import { getNote, saveNote } from "@/lib/services/note.service";
import { noteUpdateSchema } from "@/lib/validation/schemas";

export const GET = route(async () => ({ content: await getNote() }));

export const PUT = route(async ({ request }) => {
  const { content } = await parseBody(request, noteUpdateSchema);
  return { content: await saveNote(content) };
});
