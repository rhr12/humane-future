import { expect, test } from "@playwright/test";
import { PAGES } from "./pages";

test("no page scrolls sideways", async ({ page }) => {
  test.setTimeout(90_000);
  for (const path of PAGES) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
  }
});

test("the menu opens and leads somewhere", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: /menu/i });
  await menu.click();
  await page.getByRole("navigation").getByRole("link", { name: "Brands", exact: false }).first().click();
  await expect(page).toHaveURL(/\/brands/);
});
