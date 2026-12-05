import { api, parseBody } from "@/lib/api-utils";
import { deleteChange, updateChange } from "@/lib/services/records";
import { updateChangeSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(async () => updateChange(id, await parseBody(request, updateChangeSchema)));
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(() => deleteChange(id));
}
