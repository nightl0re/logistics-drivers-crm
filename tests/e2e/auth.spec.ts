import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("signed-out visitors are sent to sign in", async ({ page }) => {
  await page.goto("/drivers");
  await expect(page).toHaveURL(/\/login\?next=%2Fdrivers/);
});

test("wrong password shows one generic message", async ({ page }) => {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill("owner@example.test");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveText("Email or password is wrong.");
});

test("owner invites a recruiter who joins with the link", async ({ browser, page }) => {
  const email = `new.recruiter.${Date.now()}@example.test`;

  await signIn(page, "owner@example.test");
  await page.goto("/settings/team");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Create invite link" }).click();
  const link = await page.locator("code").first().innerText();
  expect(link).toMatch(/\/accept-invite\/[A-Za-z0-9_-]{43}$/);

  const invitee = await browser.newContext();
  const recruiter = await invitee.newPage();
  await recruiter.goto(new URL(link).pathname, { waitUntil: "networkidle" });
  await expect(recruiter.getByText("You've been invited to")).toBeVisible();
  await recruiter.getByLabel("Your name").fill("New Recruiter (test)");
  await recruiter.getByLabel("Password", { exact: true }).fill("Joined12345");
  await recruiter.getByRole("button", { name: "Join the team" }).click();
  await expect(recruiter).toHaveURL(/\/drivers/);
  await expect(recruiter.getByRole("heading", { name: "Drivers" })).toBeVisible();

  // Recruiters see the team but cannot invite.
  await recruiter.goto("/settings/team");
  await expect(recruiter.getByText(email)).toBeVisible();
  await expect(recruiter.getByRole("button", { name: "Create invite link" })).toHaveCount(0);

  // The link works only once.
  const again = await (await browser.newContext()).newPage();
  await again.goto(new URL(link).pathname);
  await expect(again.getByText("expired or was already used")).toBeVisible();
  await invitee.close();
});

test("phone search ignores formatting", async ({ page }) => {
  await signIn(page, "rita@example.test");
  await page.goto("/drivers?q=(312)%20555");
  await expect(page.getByText(/match/)).toBeVisible();
  await expect(page.locator("tbody tr").first()).toContainText("(312) 555-");
});
