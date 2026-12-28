import { expect, test } from "@playwright/test";
import { TEST_USER } from "../test-env";

test("an administrator can back up, restore and sign in again", async ({ page }) => {
  page.on("dialog", (d) => void d.accept());
  const signIn = async () => {
    await page.getByLabel("Username").fill(TEST_USER.username);
    await page.getByLabel("Password").fill(TEST_USER.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  };
  await page.goto("/admin/login");
  await signIn();
  await page.goto("/admin/data");
  await page.getByRole("button", { name: "Create a backup now" }).click();
  await expect(page.getByText(/Backup created: hf-/)).toBeVisible();
  await page.goto("/admin/content/companies/new");
  await page.getByLabel("Name (required)").fill("Added After Backup");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("heading", { name: "Added After Backup" })).toBeVisible();

  await page.goto("/admin/data");
  await page.getByText("Restore this backup").first().click();
  await page.getByLabel("Your password").first().fill(TEST_USER.password);
  await page.getByLabel("Type RESTORE to confirm").first().fill("RESTORE");
  await page.getByRole("button", { name: "Restore", exact: true }).first().click();
  await expect(page.getByText("The backup was restored.")).toBeVisible();
  await signIn();
  await page.goto("/admin/content/companies?q=Added");
  await expect(page.getByText("No records match.")).toBeVisible();
  expect((await page.request.get("/brands")).status()).toBe(200);
});
