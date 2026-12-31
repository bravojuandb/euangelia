import { expect, test } from "@playwright/test";

test("the reference field selects the verse and explains an invalid reference", async ({ page }) => {
  await page.goto("/#en/john/3/16");
  const field = page.getByRole("textbox", { name: /Go to a chapter and verse/ });
  await expect(page.locator("#verse-3-16")).toBeInViewport();
  await field.click();
  await expect(field).toHaveValue("3:16");
  await page.keyboard.type("99:1");
  await field.press("Enter");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription("There is no John 99:1.");
  await expect(page).toHaveURL(/#john\/3\/16$/);

  await field.fill("6:51");
  await expect(field).toHaveAttribute("aria-invalid", "false");
  await expect(field).toHaveAccessibleDescription("");
  await field.press("Enter");
  await expect(page.locator("#verse-6-51.is-target")).toBeInViewport();
});

test("a change of language keeps the draft until the reader follows a link", async ({ page }) => {
  await page.goto("/#en/john/3/16");
  await expect(page.locator("#verse-3-16")).toBeInViewport();
  const field = page.locator("#reference");
  await field.fill("abc");
  await field.press("Enter");
  await expect(field).toHaveAttribute("aria-invalid", "true");

  await page.getByRole("button", { name: "Español", exact: true }).click();
  await expect(field).toHaveValue("abc");
  await expect(field).toHaveAccessibleDescription("");
  await page.goto("/#john/6/51");
  await expect(field).toHaveValue("6:51");
});

test("the phone menus share the reader's settings and close before the guide opens", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/#en/john");
  await page.getByRole("button", { name: "Reading", exact: true }).click();
  const reading = page.getByRole("dialog", { name: "Reading" });
  const columns = reading.getByRole("group", { name: "Columns" });
  await columns.getByRole("button", { name: "Greek" }).click();
  await columns.getByRole("button", { name: "Latin" }).click();
  await expect(columns.getByRole("button", { name: "English" })).toBeDisabled();
  await reading.getByRole("button", { name: "Catena Aurea" }).click();
  await reading.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("#verse-1-1 .note-marker")).toBeVisible();

  await page.getByRole("button", { name: "Settings" }).click();
  const settings = page.getByRole("dialog", { name: "Settings" });
  const smaller = page.getByRole("button", { name: "Smaller text" });
  await smaller.click();
  await smaller.click();
  await expect(smaller).toBeDisabled();
  await settings.getByRole("button", { name: "How to read" }).click();
  await expect(page.getByRole("dialog", { name: "How to read this page" })).toBeVisible();
  await expect(page.locator("#settings-sheet:popover-open")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(smaller).toBeDisabled();
  const nav = page.getByRole("navigation");
  await expect(nav.getByRole("button", { name: "English" })).toBeDisabled();
  await expect(nav.getByRole("button", { name: "Catena Aurea" })).toHaveAttribute("aria-pressed", "true");
});

test("the calendar goes to the day chosen", async ({ page }) => {
  await page.goto("/#es/2026-12-28");
  const button = page.getByRole("button", { name: "Abrir el calendario" });
  await button.click();
  const calendar = page.getByRole("dialog", { name: "Abrir el calendario" });
  await expect(calendar).toContainText("diciembre de 2026");
  await expect(calendar.locator('[aria-selected="true"]')).toHaveText("28");

  await calendar.getByRole("button", { name: "Mes siguiente" }).click();
  await expect(calendar).toContainText("enero de 2027");
  await calendar.getByRole("button", { name: "miércoles, 6 de enero de 2027" }).click();
  await expect(calendar).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(page.locator(".daily-date")).toHaveText(/6 de enero de 2027/i);
  await expect(page).toHaveURL(/#2027-01-06$/);

  // A click away closes it, and so does typing in the field.
  await button.click();
  await expect(calendar).toBeVisible();
  await page.locator(".parallel-header").first().click();
  await expect(calendar).toHaveCount(0);
  await button.click();
  await page.getByLabel("Fecha", { exact: true }).focus();
  await expect(calendar).toHaveCount(0);
});

test("the keyboard walks the calendar", async ({ page }) => {
  await page.goto("/#es/2026-12-28");
  const calendar = page.getByRole("dialog", { name: "Abrir el calendario" });
  const day = (name) => calendar.getByRole("button", { name });
  await page.getByLabel("Fecha", { exact: true }).focus();
  await page.keyboard.press("Alt+ArrowDown");
  await expect(day("lunes, 28 de diciembre de 2026")).toBeFocused();
  await page.keyboard.press("End");
  await expect(day("domingo, 3 de enero de 2027")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowLeft");
  await expect(day("sábado, 26 de diciembre de 2026")).toBeFocused();
  await page.keyboard.press("Shift+PageUp");
  await expect(day("viernes, 26 de diciembre de 2025")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(calendar).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Abrir el calendario" })).toBeFocused();
  await expect(page.locator(".daily-date")).toHaveText(/28 de diciembre de 2026/i);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 700 } });

  test("the date opens the system's calendar", async ({ page }) => {
    await page.goto("/#es/2026-12-28");
    await expect(page.getByLabel("Fecha", { exact: true })).toBeVisible();
    await expect(page.locator(".date-button")).toBeHidden();
  });
});

test("the reader's own scrollbar moves the page, and leaves a word's card open", async ({ page }) => {
  await page.goto("/#en/john/3/16");
  await expect(page.locator("#verse-3-16")).toBeInViewport();
  await page.locator("#verse-3-16 .greek-text").hover();
  await page.locator('#verse-3-16 [data-word="2"]').click();
  const card = page.getByRole("dialog");
  await expect(card).toBeVisible();

  const scrollY = () => page.evaluate(() => window.scrollY);
  const foot = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  const thumb = page.locator(".page-scrollbar-thumb");
  const box = await thumb.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const { width, height } = page.viewportSize();
  expect(box.x + box.width).toBe(width);

  // Dragged past the foot, with the pointer off the bar, and past the head.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 200, height + 80, { steps: 5 });
  await expect.poll(async () => Math.abs((await scrollY()) - foot)).toBeLessThan(2);
  await page.mouse.move(x, -80, { steps: 5 });
  await expect.poll(scrollY).toBe(0);
  await page.mouse.up();
  await page.mouse.move(x, y);
  await expect(card).toBeVisible();
  expect(await scrollY()).toBe(0);

  // A press under the thumb turns a page, and the wheel still scrolls.
  await page.mouse.click(x, height - 20);
  await expect.poll(scrollY).toBeGreaterThan(height / 2);
  expect(await scrollY()).toBeLessThan(height);
  const turned = await scrollY();
  await page.mouse.wheel(0, 300);
  await expect.poll(scrollY).toBe(turned + 300);
});
