import { parseBody, route } from "@/lib/http/route";
import { deletePunchEntry, updatePunchEntry } from "@/lib/services/timeline.service";
import { objectIdSchema, punchEntryUpdateSchema, punchKindSchema } from "@/lib/validation/schemas";

type Params = { kind: string; id: string };

export const PATCH = route<Params>(async ({ request, params }) =>
  updatePunchEntry(
    punchKindSchema.parse(params.kind),
    objectIdSchema.parse(params.id),
    await parseBody(request, punchEntryUpdateSchema),
  ),
);

export const DELETE = route<Params>(({ params }) =>
  deletePunchEntry(punchKindSchema.parse(params.kind), objectIdSchema.parse(params.id)),
);
