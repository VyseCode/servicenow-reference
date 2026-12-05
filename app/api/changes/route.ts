import { api, parseBody, queryFilters } from "@/lib/api-utils";
import { createChange, listChanges } from "@/lib/services/records";
import { createChangeSchema } from "@/lib/validation";

export async function GET(request: Request) {
  return api(() => listChanges(queryFilters(request)));
}

export async function POST(request: Request) {
  return api(async () => createChange(await parseBody(request, createChangeSchema)), 201);
}
