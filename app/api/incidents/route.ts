import { api, parseBody, queryFilters } from "@/lib/api-utils";
import { createIncident, listIncidents } from "@/lib/services/records";
import { createIncidentSchema } from "@/lib/validation";

export async function GET(request: Request) {
  return api(() => listIncidents(queryFilters(request)));
}

export async function POST(request: Request) {
  return api(async () => createIncident(await parseBody(request, createIncidentSchema)), 201);
}
