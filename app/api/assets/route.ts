import { api, queryFilters } from "@/lib/api-utils";
import { listAssets } from "@/lib/services/records";

export async function GET(request: Request) {
  return api(() => listAssets(queryFilters(request)));
}
