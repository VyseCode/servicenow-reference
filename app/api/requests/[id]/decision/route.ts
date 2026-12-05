import { api, parseBody } from "@/lib/api-utils";
import { decideRequest } from "@/lib/services/records";
import { decisionSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(async () => decideRequest(id, await parseBody(request, decisionSchema)));
}
