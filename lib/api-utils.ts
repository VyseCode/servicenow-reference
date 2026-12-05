import { z } from "zod";
import { connectToDatabase } from "./db";
import { ServiceError } from "./services/records";

export async function parseBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    throw new ServiceError("Request body must be valid JSON", 400);
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new ServiceError(first ? `${first.path.join(".") || "Request"}: ${first.message}` : "Invalid request body", 400);
  }
  return parsed.data;
}

export async function api<T>(handler: () => Promise<T>, status = 200) {
  try {
    await connectToDatabase();
    return Response.json(await handler(), { status });
  } catch (error) {
    if (error instanceof ServiceError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
    }
    if (error instanceof Error && /ServerSelectionError|ECONNREFUSED/i.test(`${error.name} ${error.message}`)) {
      return Response.json({ error: "Local MongoDB is unavailable. Start MongoDB and try again." }, { status: 503 });
    }
    console.error("API error", error);
    return Response.json({ error: "Something went wrong while processing this request." }, { status: 500 });
  }
}

export function queryFilters(request: Request) {
  const query = new URL(request.url).searchParams;
  return {
    q: query.get("q") ?? undefined,
    state: query.get("state") ?? undefined,
    priority: query.get("priority") ?? undefined,
    approvalState: query.get("approvalState") ?? undefined,
    category: query.get("category") ?? undefined,
    class: query.get("class") ?? undefined,
    status: query.get("status") ?? undefined,
  };
}
