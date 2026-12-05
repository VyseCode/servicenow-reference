import { api, parseBody } from "@/lib/api-utils";
import { getAsset, updateAsset } from "@/lib/services/records";
import { updateAssetSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(() => getAsset(id));
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return api(async () => updateAsset(id, await parseBody(request, updateAssetSchema)));
}
