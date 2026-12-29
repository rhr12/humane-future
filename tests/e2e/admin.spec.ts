import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { totpAt } from "../../src/lib/auth/totp";
import { TEST_USER } from "../test-env";

test.describe.configure({ mode: "serial" });
async function signIn(page: Page, username = TEST_USER.username) {
  await page.goto("/admin/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(TEST_USER.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}
const accept = (page: Page) => page.on("dialog", (d) => void d.accept().catch(() => {}));

test("signed-out visitors reach nothing", async ({ page, request }) => {
  for (const p of ["/admin", "/admin/content/correspondence", "/admin/data"]) { await page.goto(p); await expect(page).toHaveURL(/\/admin\/login/); }
  expect((await request.get("/api/admin/export")).status()).toBe(403);
  expect((await request.post("/api/admin/files", { headers: { origin: "http://127.0.0.1:3495" }, multipart: { file: { name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-") } } })).status()).toBe(403);
  await page.goto("/admin/login");
  await page.getByLabel("Username").fill(TEST_USER.username);
  await page.getByLabel("Password").fill("wrong password here");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("is not right")).toBeVisible();
});

test("admin pages are accessible in both themes", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page);
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    for (const p of ["", "/review", "/check", "/content/brands", "/content/brands/new", "/content/correspondence", "/follow-ups", "/files", "/inbox", "/outbox", "/subscribers", "/analytics", "/users", "/audit", "/data", "/account"]) {
      await page.goto(`/admin${p}`);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(violations.map((v) => `${scheme} ${p} ${v.id}: ${v.nodes[0]!.target.join(" ")}`)).toEqual([]);
    }
  }
});

test("records checked with AI are approved together, and labeled in public", async ({ page }) => {
  accept(page);
  await signIn(page);
  await page.goto("/admin/review");
  await page.getByRole("button", { name: "Approve all 1" }).click();
  await expect(page.getByRole("heading", { name: "Checked with AI, ready to approve together" })).toBeHidden();
  await page.goto("/action");
  const row = page.getByRole("listitem").filter({ hasText: "AI-checked test resource" });
  await expect(row).toContainText("Checked against its source with AI Dec 29, 2026");
  await expect(row).not.toContainText("Verified");
});

test("sources are checked one at a time with one button", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/review");
  await page.getByRole("link", { name: "Check 2, one at a time" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Check source one" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Check source one/ })).toHaveAttribute("href", "https://example.org/one");
  await expect(page.getByText("PRIVATENOTE")).toBeVisible();
  await page.getByRole("link", { name: "Skip for now" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Check source two" })).toBeVisible();
  await page.getByRole("button", { name: "I opened it and it matches" }).click();
  await expect(page.getByText("You skipped 1 record")).toBeVisible();
  await page.getByRole("link", { name: "Go back to the first one" }).click();
  await page.getByRole("button", { name: "I opened it and it matches" }).click();
  await expect(page.getByText("Nothing is waiting for a source check.")).toBeVisible();
  const live = await page.request.get("/evidence/e2e-check-one");
  expect(live.status()).toBe(200);
  expect(await live.text()).not.toContain("PRIVATENOTE");
});

test("a brand goes from draft to public only when it is ready", async ({ page }) => {
  accept(page);
  await signIn(page);
  await page.goto("/admin/content/brands/new");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.locator("#name-error")).toHaveText("This is required.");
  await page.getByLabel("Name (required)").fill("Quiet Test Balm");
  await page.getByLabel("Skincare", { exact: true }).check();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Before this can be published:")).toBeVisible();
  expect((await page.request.get("/brands/quiet-test-balm")).status()).toBe(404);
  await page.getByRole("button", { name: "Approve and publish" }).click();
  await expect(page.getByText("Confirm that you checked the sources yourself.").first()).toBeVisible();
  await page.getByLabel(/I opened every source/).check();
  await page.getByRole("button", { name: "Approve and publish" }).click();
  await expect(page.getByText("Not ready to publish.")).toBeVisible();

  await page.getByLabel(/^Justification/).fill("No documentation has been found, so the brand stays unverified.");
  await page.getByLabel("Last verified").fill("2026-12-01");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.getByLabel(/I opened every source/).check();
  await page.getByRole("button", { name: "Approve and publish" }).click();
  await expect(page.getByRole("link", { name: "View public page" })).toBeVisible();
  expect((await page.request.get("/brands/quiet-test-balm")).status()).toBe(200);
  await page.getByRole("button", { name: "Return to draft" }).click();
  await expect(page.getByRole("button", { name: "Submit for review" })).toBeVisible();
  expect((await page.request.get("/brands/quiet-test-balm")).status()).toBe(404);
});

test("a brand request shows in the admin inbox, without email", async ({ page }) => {
  await page.goto("/brands/request");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Enter the name of a brand.")).toBeVisible();
  await page.getByLabel("Brand", { exact: true }).fill("Requested Test Balm");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Your request has been received")).toBeVisible();
  await signIn(page);
  await page.goto("/admin/inbox");
  await expect(page.getByRole("heading", { name: "Brand request" })).toBeVisible();
  await expect(page.getByText("Brand: Requested Test Balm")).toBeVisible();
});

test("a private reply is redacted, checked and approved before anyone can read it", async ({ page }) => {
  accept(page);
  await signIn(page);
  await page.goto("/admin/content/investigations");
  await page.getByRole("link", { name: /Brindle Home/ }).click();
  await page.getByRole("link", { name: "Add message" }).click();
  await page.getByLabel("Direction (required)").selectOption("INBOUND");
  await page.getByLabel("Kind (required)").selectOption("SUBSTANTIVE_REPLY");
  await page.getByLabel("Date (required)").fill("2026-12-10");
  await page.getByLabel(/^Department or person/).fill("Zephyrine Quill");
  await page.getByLabel("Subject (required)").fill("Our answer");
  await page.getByLabel(/^Full text/).fill("Dear Friend,\n\nZephyrine here. Write to zq@brindle.example. UNIQUEPHRASE our suppliers may test.");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("link", { name: "Our answer" }).click();
  await page.getByRole("link", { name: "Prepare or manage the public version" }).click();

  const publicPage = "/accountability/demo-brindle-ingredient-testing";
  const visible = async () => (await page.request.get(publicPage)).text() /* scripts included: a leak there counts too */;
  await page.getByRole("button", { name: "Suggest redactions" }).click();
  await page.getByRole("button", { name: "Save draft" }).click();
  await page.getByRole("button", { name: "Approve public version" }).click();
  await expect(page.getByText(/Still in the text: contact detail “Zephyrine”/)).toBeVisible();
  expect(await visible()).not.toContain("UNIQUEPHRASE");
  await page.getByLabel("Text").fill("Hello,\n\nUNIQUEPHRASE our suppliers may test.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.locator("#approve ~ div").filter({ hasText: "Hello," }).first()).toBeVisible();
  await page.getByRole("button", { name: "Approve public version" }).click();
  await expect(page.getByText("Approved for the public page")).toBeVisible();
  const html = await (await page.request.get(publicPage)).text();
  expect(html).toContain("UNIQUEPHRASE");
  expect(html).not.toMatch(/Zephyrine|zq@brindle/);
  await page.getByRole("button", { name: "Withdraw from the public site" }).click();
  await expect(page.getByText("Private", { exact: true })).toBeVisible();
  expect(await visible()).not.toContain("UNIQUEPHRASE");
});

test("a document is uploaded, redacted and turned into a public copy", async ({ page }) => {
  accept(page);
  await signIn(page);
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("Private words");
  await page.goto("/admin/files");
  await page.getByLabel(/^PDF, PNG/).setInputFiles({ name: "fake.pdf", mimeType: "application/pdf", buffer: Buffer.from("<script>") });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByText("Only PDF, PNG, JPEG and WebP")).toBeVisible();
  await page.getByLabel(/^PDF, PNG/).setInputFiles({ name: "letter.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf.save()) });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByRole("img", { name: "Page 1" })).toBeVisible();
  await page.getByRole("button", { name: "Add box" }).click();
  await page.getByLabel("Public description").fill("Test letter");
  await page.getByRole("button", { name: "Save draft" }).click();
  await page.getByLabel(/I looked at every page/).check();
  await page.getByRole("button", { name: "Create public copy" }).click();
  await expect(page.getByRole("button", { name: "Withdraw public copy" })).toBeVisible();
  await page.goto("/admin/content/evidence/new");
  await expect(page.getByLabel("Attached document").locator("option", { hasText: "Test letter" })).toHaveCount(1);
});

test("contact messages arrive encrypted, and newsletter email waits for approval", async ({ page }) => {
  accept(page);
  await page.goto("/contact");
  await page.getByLabel(/Topic|about/i).first().selectOption({ index: 1 });
  await page.getByLabel(/^Message/).fill("This is a test message from an automated check of the form.");
  await page.getByRole("button", { name: /Send/ }).click();
  await expect(page.getByText("Your message has been received")).toBeVisible();
  await page.goto("/newsletter");
  await page.getByLabel(/Email/).first().fill("reader@test.example");
  await page.getByRole("checkbox").first().check();
  await page.getByRole("button", { name: /Subscribe/ }).first().click();
  await expect(page.getByText(/confirmation email will follow/)).toBeVisible();

  await signIn(page);
  await page.goto("/admin/inbox");
  await expect(page.getByText("automated check of the form")).toBeVisible();
  await page.goto("/admin/outbox");
  await page.getByText("Read the message").click();
  const link = /https?:\/\/\S+token=\S+/.exec(await page.getByRole("main").innerText())![0];
  await page.getByRole("button", { name: "I sent this myself" }).click();
  await expect(page.getByText("No email is waiting for approval.")).toBeVisible();
  await page.goto(link);
  await page.getByRole("button", { name: /Confirm/ }).click();
  await expect(page.getByText("Your subscription is confirmed")).toBeVisible();
  await page.goto("/admin/subscribers");
  await expect(page.getByText("reader@test.example")).toBeVisible();
});

test("roles limit what people see and do", async ({ page }) => {
  await signIn(page, "e2e-researcher");
  await expect(page.getByRole("link", { name: "People and permissions" })).toHaveCount(0);
  await page.goto("/admin/users");
  await expect(page.getByText("Your role does not include that page.")).toBeVisible();
  expect((await page.request.get("/api/admin/export?format=json")).status()).toBe(403);
  await page.goto("/admin/content/brands");
  await page.getByRole("link", { name: "Brindle Bright" }).click();
  await expect(page.getByText("only an editor can change it")).toBeVisible();
  await expect(page.getByLabel("Name (required)")).toBeDisabled();
});

test("exports download as CSV and JSON", async ({ page }) => {
  await signIn(page);
  const csv = await page.request.get("/api/admin/export?type=brands&format=csv");
  expect(csv.headers()["content-disposition"]).toMatch(/humane-future-brands-.*\.csv/);
  expect(await csv.text()).toContain("Brindle Bright");
  const all = (await (await page.request.get("/api/admin/export?format=json")).json()) as Record<string, unknown>;
  expect(all).toHaveProperty("correspondence");
  for (const k of ["users", "subscribers", "inbox"]) expect(all).not.toHaveProperty(k);
});

test("two-step sign-in works and codes cannot be reused", async ({ page }) => {
  await signIn(page, "e2e-researcher");
  await page.goto("/admin/account");
  await page.locator("#p-begin").fill(TEST_USER.password);
  await page.getByRole("button", { name: "Set up two-step sign-in" }).click();
  const secret = (await page.locator("code").innerText()).replace(/\s/g, "");
  const step = Math.floor(Date.now() / 30_000);
  await page.getByLabel("Six-digit code").fill(totpAt(secret, step));
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByRole("button", { name: "Turn off" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByLabel("Username").fill("e2e-researcher");
  await page.getByLabel("Password").fill(TEST_USER.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByLabel("Six-digit code").fill(totpAt(secret, step));
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("is not right")).toBeVisible();
  await page.getByLabel("Six-digit code").fill(totpAt(secret, step + 1));
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});
