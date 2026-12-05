import assert from "node:assert/strict";
import test from "node:test";
import { createChangeSchema, createIncidentSchema, createRequestSchema, decisionSchema } from "../lib/validation";

test("incident schema applies safe defaults and normalizes email", () => {
  const parsed = createIncidentSchema.parse({
    shortDescription: "VPN is unavailable",
    description: "The demo user cannot connect.",
    caller: "Jordan Davis",
    email: "JORDAN@example.test",
    category: "Network",
  });
  assert.equal(parsed.priority, "Medium");
  assert.equal(parsed.state, "New");
  assert.equal(parsed.email, "jordan@example.test");
});

test("request schema treats a blank optional date as omitted", () => {
  const parsed = createRequestSchema.parse({
    catalogItemId: "catalog-item-id",
    requestedFor: "Jordan Davis",
    description: "Demo-only request",
    quantity: "2",
    neededBy: "",
  });
  assert.equal(parsed.quantity, 2);
  assert.equal(parsed.neededBy, undefined);
});

test("change window must end after it starts", () => {
  const result = createChangeSchema.safeParse({
    shortDescription: "Test change",
    description: "A local test change.",
    startDate: "2026-12-05T12:00:00.000Z",
    endDate: "2026-12-05T11:00:00.000Z",
    assignmentGroup: "Infrastructure",
  });
  assert.equal(result.success, false);
});

test("approval decisions default their actor and notes", () => {
  assert.deepEqual(decisionSchema.parse({ decision: "approve" }), {
    decision: "approve",
    notes: "",
    actor: "Jordan Davis",
  });
});
