import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";
import { COLLECT_KEY } from "../../playwright.static.config";

/** Every test also fails on script errors, blocked scripts, failed requests, and anything sent to a server except a brand request. */
const test = base.extend<{ watch: void }>({
  watch: [async ({ page }, use) => {
    const wrong: string[] = [];
    page.on("pageerror", (e) => wrong.push(e.message));
    page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404")) wrong.push(m.text()); });
    page.on("request", (r) => { if (r.method() !== "GET" && !(r.url().endsWith("/requests") && page.url().endsWith("/brands/request"))) wrong.push(`${r.method()} ${r.url()}`); });
    await use();
    expect(wrong).toEqual([]);
  }, { auto: true }],
});
const rows = (page: Page) => page.locator("[data-q]:not([data-other])").filter({ visible: true });
const count = (page: Page) => page.locator("[data-count]");

test("search and filters work, and can be combined, cleared and shared", async ({ page }) => {
  await page.goto("/brands");
  await expect(count(page)).toHaveText("10 brands found");
  await page.getByLabel("Brand or parent company").fill("BRINDLE");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(count(page)).toHaveText("1 brand found");
  await expect(rows(page)).toHaveCount(1);
  await expect(page.getByLabel("Brand or parent company")).toHaveValue("BRINDLE");
  await page.getByRole("link", { name: "Clear" }).click();
  await expect(rows(page)).toHaveCount(10);
  await page.goto("/brands?classification=VERIFIED_CRUELTY_FREE");
  await expect(page.getByLabel("Classification")).toHaveValue("VERIFIED_CRUELTY_FREE");
  const verified = await rows(page).count();
  expect(verified).toBeGreaterThan(0);
  expect(verified).toBeLessThan(10);
  await expect(rows(page).getByText("Independently certified cruelty-free")).toHaveCount(verified);
  await page.goto("/brands?q=nothing-like-this");
  await expect(page.getByText("No brands match those filters.")).toBeVisible();
  await page.goto("/brands?classification=INVENTED&page=99");
  await expect(rows(page)).toHaveCount(10);
});

for (const [path, name, value] of [["/accountability", "response", "NO_RESPONSE_RECEIVED"], ["/news", "type", "INVESTIGATION"], ["/evidence", "nature", "CORPORATE_CLAIM"], ["/petitions", "status", "ACTIVE"], ["/reach-out", "category", "ANIMAL_WELFARE_ORGANIZATION"]] as const)
  test(`${path} filters by ${name}`, async ({ page }) => {
    await page.goto(path);
    await expect(count(page)).toHaveText(/^\d+ /);
    const all = await rows(page).count();
    await page.goto(`${path}?${name}=${value}`);
    await expect(page.locator("html[data-filtering]")).toHaveCount(0); // rows stay hidden until they are filtered
    await expect.poll(() => rows(page).count()).toBeLessThan(all);
    expect(await rows(page).count()).toBeGreaterThan(0);
    await expect(count(page)).toHaveText(new RegExp(`^${await rows(page).count()} `));
  });

test("alternatives finds replacements of the same type, and compares them", async ({ page }) => {
  await page.goto("/alternatives?q=cleanser");
  await expect(page.getByRole("heading", { name: "What you searched for" })).toBeVisible();
  expect(await rows(page).count()).toBeGreaterThanOrEqual(2);
  await page.getByRole("checkbox", { name: /Compare/ }).nth(0).check();
  await page.getByRole("checkbox", { name: /Compare/ }).nth(1).check();
  await page.getByRole("button", { name: "Compare selected products" }).click();
  await expect(page.locator("thead th")).toHaveCount(2);
  await page.goto("/alternatives/compare");
  await expect(page.getByText("Choose at least two products to compare.")).toBeVisible();
});

test("site search covers every kind of record", async ({ page }) => {
  await page.goto("/search?q=brindle");
  await expect(page.getByRole("status")).toHaveText(/\d+ results for “brindle”/);
  await page.getByRole("link", { name: "Brindle Bright", exact: true }).click();
  await expect(page).toHaveURL(/\/brands\//);
  await page.goto("/search?q=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E");
  await expect(page.getByText("Nothing matched.")).toBeVisible();
});

test("the representative finder keeps the county in the browser", async ({ page }) => {
  const asked: string[] = [];
  await page.goto("/reach-out");
  await page.waitForLoadState("networkidle");
  page.on("request", (r) => asked.push(new URL(r.url()).pathname + new URL(r.url()).search));
  await page.getByLabel("State or territory").selectOption("CA");
  await expect(page.getByRole("heading", { name: "Invented Senator One" })).toBeVisible();
  await page.getByLabel("County or equivalent").selectOption({ label: "Test County" });
  await expect(page.getByText("is divided between 2 congressional districts")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Invented Representative/ })).toHaveCount(2);
  await page.getByLabel("County or equivalent").selectOption({ label: "Other County" });
  await expect(page.getByRole("heading", { name: "Invented Representative C" })).toBeVisible();
  expect(asked).toEqual(["/data/representatives/CA.json"]);
  expect(page.url()).toMatch(/\/reach-out$/);
});

test("petitions, letters, the checklist and the anatomy tool work", async ({ page }) => {
  await page.goto("/petitions");
  await expect(page.getByRole("link", { name: "Open the official page" }).first()).toHaveAttribute("href", /^https:/);
  await page.goto("/reach-out/templates?template=call-congress");
  await expect(page.getByLabel("Template", { exact: true })).toHaveValue("call-congress");
  await page.goto("/reach-out/companies?company=demo-larkspur-care");
  await expect(page.getByRole("link", { name: "Open in my email app" })).toHaveAttribute("href", /^mailto:care@example\.org\?/);
  await page.goto("/action/checklist");
  await page.getByRole("checkbox").first().check();
  await page.reload();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  await page.goto("/dissection/anatomy");
  await page.getByRole("button", { name: /Test yourself/ }).click();
});

test("features that need a server say so and offer another way", async ({ page }) => {
  await page.goto("/newsletter");
  await expect(page.getByText("Email news is not available yet.")).toBeVisible();
  await expect(page.locator("main form")).toHaveCount(0);
  await page.goto("/contact?topic=correction");
  await expect(page.getByLabel("What is this about?")).toHaveValue("correction");
  await page.getByLabel("Message").fill("Hello & welcome");
  await expect(page.getByRole("link", { name: "Open in my email app" })).toHaveAttribute("href", "mailto:corrections@ourhumanefuture.org?subject=Correction%20or%20update&body=Hello%20%26%20welcome");
  await page.goto("/about/privacy");
  await expect(page.getByText(/Apart from brand requests, this site cannot receive forms/)).toBeVisible();
});

test("there is no admin area, server route or cookie, and the security headers are set", async ({ page, request, context }) => {
  for (const p of ["/admin", "/admin/login", "/api/admin/export", "/api/analytics", "/api/health", "/no-such-page"]) expect((await request.get(p)).status(), p).toBe(404);
  const home = await page.goto("/");
  expect(home!.headers()).toMatchObject({ "x-frame-options": "DENY", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" });
  expect(home!.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(home!.headers()["access-control-allow-origin"]).toBeUndefined();
  expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content")).not.toMatch(/script-src[^;]*unsafe/);
  expect(await context.cookies()).toEqual([]);
});

test("an added script does not run", async ({ page }) => {
  await page.route("**/about", async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace("</body>", "<script>window.injected = 1</script></body>") }); });
  page.removeAllListeners("console"); // the browser reports the block, which is the point
  await page.goto("/about");
  expect(await page.evaluate(() => "injected" in window)).toBe(false);
});

for (const colorScheme of ["light", "dark"] as const)
  test(`pages that behave differently are accessible in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const p of ["/", "/brands?q=zzz", "/alternatives?q=cleanser", "/search?q=brindle", "/reach-out?state=CA&county=06001", "/contact", "/newsletter", "/brands/request"]) {
      await page.goto(p);
      await page.waitForLoadState("networkidle");
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(violations.map((v) => `${p} ${v.id}: ${v.nodes[0]!.target.join(" ")}`)).toEqual([]);
    }
  });

test("a brand request waits at the host for the collector, and nobody else", async ({ page, request, baseURL }) => {
  const headers = { authorization: `Bearer ${COLLECT_KEY}` };
  type Item = { id: string; brand: string; note: string };
  const waiting = async () => ((await (await request.get("/requests", { headers })).json()) as { items: Item[] }).items;
  const remove = (items: Item[]) => request.delete("/requests", { headers, data: { ids: items.map((x) => x.id) } });
  await remove(await waiting()); // left over from an earlier run

  await page.goto("/brands");
  await page.getByRole("link", { name: "Request a brand" }).click();
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Enter the name of a brand.")).toBeFocused();
  await page.getByLabel("Brand", { exact: true }).fill("Quiet Test Balm");
  await page.getByLabel(/Anything that would help/).fill("Seen in a shop");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Your request has been received")).toBeVisible();

  const post = (data: unknown, extra: Record<string, string> = {}) => request.post("/requests", { data: JSON.stringify(data), headers: { "content-type": "application/json", origin: baseURL!, ...extra } });
  expect((await post({ brand: "From elsewhere" }, { origin: "https://evil.example" })).status()).toBe(403);
  expect((await post({ brand: "Plain form" }, { "content-type": "text/plain" })).status()).toBe(413);
  expect((await post({ brand: "x".repeat(5000) })).status()).toBe(413);
  expect((await post({ brand: " " })).status()).toBe(400);
  expect((await post({ brand: "Robot", website: "x" })).status()).toBe(200);
  expect((await request.get("/requests")).status()).toBe(404);
  expect((await request.delete("/requests", { data: { ids: [] }, headers: { authorization: "Bearer wrong" } })).status()).toBe(404);

  const items = await waiting();
  expect(items.map((x) => x.brand)).toEqual(["Quiet Test Balm"]);
  expect(Object.keys(items[0]!).sort()).toEqual(["at", "brand", "id", "note"]);
  expect((await remove(items)).status()).toBe(200);
  expect(await waiting()).toEqual([]);
});
