import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test("every internal link and anchor works", () => {
  const out = execFileSync("node", ["scripts/check-links.mjs", "http://127.0.0.1:3495"], { encoding: "utf8" });
  expect(out).toContain("No broken links.");
});

test("brands can be searched and filtered by address", async ({ page }) => {
  await page.goto("/brands");
  await page.getByLabel("Classification").selectOption({ label: "Independently certified cruelty-free" });
  await page.getByRole("main").getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/classification=VERIFIED_CRUELTY_FREE/);
  await expect(page.getByRole("link", { name: "Moss & Meadow" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Brindle Bright" })).toHaveCount(0);
});

test("every brand shows a reason for its classification, and demos are labeled", async ({ page }) => {
  await page.goto("/brands/demo-brindle-bright");
  await expect(page.getByText("Documented animal testing").first()).toBeVisible();
  await expect(page.getByText("Fictional demo").first()).toBeVisible();
});

test("a visitor can find their senators and representatives by state and county", async ({ page }) => {
  await page.goto("/reach-out");
  await page.getByLabel("State or territory").selectOption("CA");
  await expect(page.getByText("Invented Senator One")).toBeVisible();
  await page.getByLabel("County or equivalent").selectOption({ label: "Test County" });
  await expect(page.getByText("Invented Representative A")).toBeVisible();
  await expect(page.getByText("Invented Representative B")).toBeVisible();
  await expect(page.getByText("Invented Representative C")).toHaveCount(0);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

test("a letter is addressed to the chosen company, and nothing is sent", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", (r) => r.method() === "POST" && !r.url().includes("/api/analytics") && posts.push(r.url()));
  await page.goto("/reach-out/companies");
  const mail = page.getByRole("link", { name: "Open in my email app" });
  await expect(mail).toHaveCount(0);
  await page.getByLabel("Company", { exact: true }).selectOption({ label: "Larkspur Laboratories, Customer care (demonstration)" });
  await page.getByLabel(/Brand or product/).fill("Example Balm");
  await expect(mail).toHaveAttribute("href", /^mailto:care@example\.org\?subject=.+&body=.+Example%20Balm/);
  expect(posts).toEqual([]);
});

test("letters fill in as the visitor types, and nothing is sent", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", (r) => r.method() === "POST" && !r.url().includes("/api/analytics") && posts.push(r.url()));
  await page.goto("/reach-out/templates?template=company-questions");
  await page.getByLabel(/Brand or product/).fill("Example Balm");
  await expect(page.getByText(/policy for Example Balm/).first()).toBeVisible();
  expect(posts).toEqual([]);
});

test("the contact form explains mistakes and keeps what was typed", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel(/^Message/).fill("Too short");
  await page.getByRole("button", { name: /Send/ }).click();
  await expect(page.locator('[aria-invalid="true"]').first()).toBeVisible();
  await expect(page.getByLabel(/^Message/)).toHaveValue("Too short");
});

test("the keyboard reaches the content first", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

test("visitors get no cookies, and pages carry security headers", async ({ page, context }) => {
  const res = await page.goto("/brands");
  const h = res!.headers();
  expect(h["content-security-policy"]).toMatch(/script-src 'self' 'nonce-/);
  expect(h["x-frame-options"]).toBe("DENY");
  expect(await context.cookies()).toEqual([]);
});

test("the page counter respects Do Not Track", async ({ browser }) => {
  const context = await browser.newContext({ extraHTTPHeaders: { "sec-gpc": "1" } });
  await context.addInitScript(() => Object.defineProperty(navigator, "globalPrivacyControl", { value: true }));
  const page = await context.newPage();
  const sent: string[] = [];
  page.on("request", (r) => r.url().includes("/api/analytics") && sent.push(r.url()));
  await page.goto("http://127.0.0.1:3495/about");
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
  await context.close();
});

test("the public server has no admin area, no private files and no demonstration records", async ({ request }) => {
  const site = "http://127.0.0.1:3496";
  for (const path of ["/admin", "/admin/login", "/api/admin/export", "/api/admin/files/x/1", "/admin/content/brands"]) expect((await request.get(site + path)).status(), path).toBe(404);
  const brands = await request.get(`${site}/brands`);
  expect(brands.status()).toBe(200);
  expect(await brands.text()).not.toContain("Brindle");
  expect((await request.get(`${site}/brands/demo-brindle-bright`)).status()).toBe(404);
  expect(await (await request.get(`${site}/robots.txt`)).text()).toMatch(/Disallow: \//);
});
