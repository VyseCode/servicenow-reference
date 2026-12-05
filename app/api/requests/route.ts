import { api, parseBody, queryFilters } from "@/lib/api-utils";
import { createRequest, listRequests } from "@/lib/services/records";
import { createRequestSchema } from "@/lib/validation";

export async function GET(request: Request) {
  return api(() => listRequests(queryFilters(request)));
}

export async function POST(request: Request) {
  return api(async () => createRequest(await parseBody(request, createRequestSchema)), 201);
}
