import { z } from "zod";
import { parseBody, route } from "@/lib/http/route";
import { deletePunchEntry, updatePunchEntry } from "@/lib/services/punchclock.service";
import { objectIdSchema, punchEntryUpdateSchema } from "@/lib/validation/schemas";

type Params = { kind: string; id: string };

const kindSchema = z.enum(["task", "break"]);

export const PATCH = route<Params>(async ({ request, params }) =>
  updatePunchEntry(
    kindSchema.parse(params.kind),
    objectIdSchema.parse(params.id),
    await parseBody(request, punchEntryUpdateSchema),
  ),
);

export const DELETE = route<Params>(({ params }) =>
  deletePunchEntry(kindSchema.parse(params.kind), objectIdSchema.parse(params.id)),
);
