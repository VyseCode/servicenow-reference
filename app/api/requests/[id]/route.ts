import { api, parseBody } from "@/lib/api-utils";
import { deleteRequest, getRequest, updateRequest } from "@/lib/services/records";
import { updateRequestSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(() => getRequest(id));
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(async () => updateRequest(id, await parseBody(request, updateRequestSchema)));
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(() => deleteRequest(id));
}
