import { api, parseBody } from "@/lib/api-utils";
import { deleteIncident, getIncident, updateIncident } from "@/lib/services/records";
import { updateIncidentSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(() => getIncident(id));
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(async () => updateIncident(id, await parseBody(request, updateIncidentSchema)));
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(() => deleteIncident(id));
}
