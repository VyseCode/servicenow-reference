import { expect, test } from "@playwright/test";

test("main workspace routes and incident, request, change, catalog, and CMDB flows", async ({ page }) => {
  const browserErrors: string[] = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });
  const routes = [
    ["/", "Good morning, Jordan"],
    ["/incidents", "Incidents"],
    ["/requests", "Requests & approvals"],
    ["/catalog", "Service catalog"],
    ["/changes", "Change calendar"],
    ["/cmdb", "Configuration items"],
  ] as const;
  for (const [path, heading] of routes) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }

  const marker = `Browser smoke ${Date.now()}`;

  await page.goto("/");
  await page.getByRole("combobox").fill("INC0010924");
  await page.getByRole("option", { name: /Incidents/ }).click();
  await expect(page).toHaveURL(/\/incidents\?q=/);
  await expect(page.getByText("INC0010924", { exact: true })).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: "＋ New incident" }).click();
  await expect(page.getByRole("dialog", { name: "Create incident" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.goto("/incidents");
  await page.getByRole("button", { name: "＋ New incident" }).click();
  await page.getByLabel("Short description *").fill(`${marker} incident`);
  await page.getByLabel("Caller *").fill("Smoke Test User");
  await page.getByLabel("Email *").fill("smoke@example.test");
  await page.getByLabel("Category *").selectOption("Network");
  await page.locator("#inc-priority").selectOption("Medium");
  await page.locator("#inc-description").fill("Browser-driven incident CRUD verification.");
  await page.getByRole("button", { name: "Create incident" }).click();
  await expect(page.getByRole("heading", { name: /INC\d+ · Incident/ })).toBeVisible();
  await page.locator("#inc-edit-state").selectOption("In Progress");
  await page.locator("#inc-edit-priority").selectOption("High");
  await page.getByLabel("Assigned to").fill("Smoke Assignee");
  await page.getByRole("button", { name: "Save assignment" }).click();
  await page.getByLabel("Add work note").fill("Browser smoke comment persisted.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Browser smoke comment persisted.")).toBeVisible();
  const incidentRow = page.getByRole("row").filter({ hasText: `${marker} incident` });
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete incident" }).click();
  await expect(incidentRow).toHaveCount(0);

  await page.goto("/requests");
  await page.getByRole("button", { name: "＋ New request" }).click();
  await page.locator("#req-item").selectOption({ index: 1 });
  await page.getByLabel("Requested for *").fill(`${marker} approval`);
  await page.getByLabel("Business justification *").fill("Browser-driven request CRUD verification.");
  await page.getByRole("button", { name: "Submit request" }).click();
  const approvedRow = page.getByRole("row").filter({ hasText: `${marker} approval` });
  await expect(approvedRow).toBeVisible();
  await approvedRow.getByRole("button", { name: "Review" }).click();
  await page.getByLabel("Business justification").fill("Updated request justification.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByLabel("Approval notes").fill("Approved in browser smoke.");
  await page.getByRole("button", { name: "Approve request" }).click();
  await expect(page.getByRole("dialog").getByText("Approved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mark fulfilled" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(approvedRow).toHaveCount(0);

  await page.getByRole("button", { name: "＋ New request" }).click();
  await page.locator("#req-item").selectOption({ index: 1 });
  await page.getByLabel("Requested for *").fill(`${marker} rejection`);
  await page.getByLabel("Business justification *").fill("Request to verify rejection path.");
  await page.getByRole("button", { name: "Submit request" }).click();
  const rejectedRow = page.getByRole("row").filter({ hasText: `${marker} rejection` });
  await expect(rejectedRow).toBeVisible();
  await rejectedRow.getByRole("button", { name: "Review" }).click();
  await page.getByRole("button", { name: "Reject" }).click();
  await expect(page.getByRole("dialog").getByText("Rejected", { exact: true })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(rejectedRow).toHaveCount(0);

  await page.goto("/catalog");
  await page.getByRole("button", { name: "Request service" }).first().click();
  await page.getByLabel("Requested for *").fill(`${marker} catalog`);
  await page.getByLabel("Business justification *").fill("Catalog request smoke verification.");
  await page.getByRole("button", { name: "Submit request" }).click();
  await expect(page.getByRole("status")).toContainText("submitted for approval");
  await page.goto("/requests");
  const catalogRow = page.getByRole("row").filter({ hasText: `${marker} catalog` });
  await expect(catalogRow).toBeVisible();
  await catalogRow.getByRole("button", { name: "Review" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(catalogRow).toHaveCount(0);

  await page.goto("/changes");
  await page.getByRole("button", { name: "＋ New change" }).click();
  await page.getByLabel("Short description *").fill(`${marker} change`);
  await page.getByLabel("Assignment group *").fill("Smoke Test Group");
  await page.getByLabel("Implementation plan *").fill("Verify create, approval, scheduling, update, and delete.");
  await page.getByRole("button", { name: "Submit for approval" }).click();
  const changeCard = page.getByRole("button").filter({ hasText: `${marker} change` });
  await expect(changeCard).toBeVisible();
  const changeNumber = (await changeCard.textContent())?.match(/CHG\d+/)?.[0] ?? "";
  await changeCard.click();
  await page.getByLabel("Short description").fill(`${marker} change updated`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByLabel("Review notes").fill("Approved in browser smoke.");
  await page.getByRole("button", { name: "Approve & schedule" }).click();
  await expect(page.locator("#chg-edit-state")).toHaveValue("Scheduled");
  await page.locator("#chg-edit-state").selectOption("Implement");
  await expect(page.locator("#chg-edit-state")).toHaveValue("Implement");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("button").filter({ hasText: changeNumber })).toHaveCount(0);

  await page.goto("/cmdb");
  const assetRow = page.getByRole("row").filter({ hasText: "AST-005621" });
  const originalLocation = await assetRow.locator("td").nth(4).textContent();
  await assetRow.getByRole("button", { name: "Details" }).click();
  await page.getByLabel("Location").fill(`${marker} lab`);
  await page.locator("#asset-status").selectOption("Available");
  await page.getByRole("button", { name: "Update configuration item" }).click();
  await expect(page.getByLabel("Location")).toHaveValue(`${marker} lab`);
  await page.getByLabel("Location").fill(originalLocation?.trim() ?? "San Francisco · 4F");
  await page.locator("#asset-status").selectOption("In use");
  await page.getByRole("button", { name: "Update configuration item" }).click();
  await expect(page.locator("#asset-status")).toHaveValue("In use");

  expect(browserErrors, "browser console and uncaught errors").toEqual([]);
});
