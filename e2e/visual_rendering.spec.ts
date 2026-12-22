import { test, expect } from "@playwright/test";

test.describe("Visual rendering", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector(".cm-editor");
  });

  test("editor displays content correctly", async ({ page }) => {
    const editor = page.locator('[data-stheno-target="editor"] .cm-content');
    await editor.click();
    await page.keyboard.type("**bold text**");

    // Verify content is displayed
    await expect(editor).toContainText("bold text");
  });

  test("code blocks render properly", async ({ page }) => {
    const editor = page.locator('[data-stheno-target="editor"] .cm-content');
    await editor.click();
    await page.keyboard.type("```\ncode block\n```");

    await expect(editor).toContainText("code block");
  });

  test("frontmatter renders correctly", async ({ page }) => {
    const editor = page.locator('[data-stheno-target="editor"] .cm-content');
    await editor.click();
    await page.keyboard.type("---\ntitle: Test\n---");

    await expect(editor).toContainText("title");
  });

  test("multiple formatting types coexist", async ({ page }) => {
    const editor = page.locator('[data-stheno-target="editor"] .cm-content');
    await editor.click();
    await page.keyboard.type("# Heading\n\n**bold** and *italic*\n\n> quote");

    await expect(editor).toContainText("Heading");
    await expect(editor).toContainText("bold");
    await expect(editor).toContainText("italic");
    await expect(editor).toContainText("quote");
  });

  test("heading font size does not compound in nested spans", async ({ page }) => {
    const editor = page.locator('[data-stheno-target="editor"] .cm-content');
    await editor.click();
    await page.keyboard.type("# Heading");
    await page.waitForSelector(".stheno-line-h1 .stheno-h1:not(.stheno-meta)");

    // The decoration and the highlight style each add a `stheno-h1` span.
    // Each span must have the same size: two times the size of the line.
    const sizes = await page.evaluate(() => {
      const line = document.querySelector(".stheno-line-h1")!;
      const px = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
      return {
        line: px(line),
        spans: [...line.querySelectorAll(".stheno-h1")].map(px),
      };
    });

    expect(sizes.spans.length).toBeGreaterThan(0);
    for (const size of sizes.spans) {
      expect(size).toBeCloseTo(sizes.line * 2, 1);
    }
  });
});
