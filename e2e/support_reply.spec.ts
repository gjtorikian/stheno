import { expect, test } from "@playwright/test";

test("preview and check a saved reply without changing the template", async ({ page }) => {
  await page.goto("http://127.0.0.1:4322/stheno/");
  const editor = page.locator(".cm-content");
  const review = page.locator('[aria-live="polite"]').filter({
    hasText: /Missing value|No suggestions|Replace|Explain the next step/,
  });

  await expect(review).toContainText("Missing value for refund.date");
  await expect(editor).toContainText("Alice");
  await page.getByRole("button", { name: "Supply refund date" }).click();
  await expect(review).toContainText("No suggestions");
  await expect(editor).toContainText("December 12");
  await editor.getByText("Alice").click();
  await expect(editor).toContainText("{{ customer.name }}");

  await page.getByRole("button", { name: "Clear draft" }).click();
  await page.keyboard.type("/refund");
  await page.getByRole("option", { name: /refund/ }).click();
  await expect(editor).toContainText("December 12");
  await page.keyboard.type(" TODO obviously");
  await expect(review).toContainText("Explain the next step");
  await expect(review).toContainText("Replace");

  await page.getByRole("button", { name: "Clear draft" }).click();
  await page.keyboard.type("Hi {{ cust");
  await page.getByRole("option", { name: /customer.name/ }).click();
  await expect(editor).toContainText("customer.name");
});
