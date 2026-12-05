import { api, queryFilters } from "@/lib/api-utils";
import { listCatalog } from "@/lib/services/records";

export async function GET(request: Request) {
  return api(() => listCatalog(queryFilters(request)));
}
