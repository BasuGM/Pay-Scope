import { expect, test } from "@playwright/test";
import { sitePath } from "../src/lib/paths";

const routes = ["/salary/", "/tax/", "/compare/", "/cashflow/", "/career/", "/wealth/", "/learn/"];

test("sample figures and every tool route render", async ({ page }) => {
  const home = await page.goto(sitePath("/"));
  expect(home?.ok()).toBeTruthy();
  await expect(page.getByRole("heading", { name: "Your salary is more than a number." })).toBeVisible();
  await expect(page.getByText("₹1,31,922").first()).toBeVisible();

  for (const path of routes) {
    const response = await page.goto(sitePath(path));
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  await expect(page.getByRole("heading", { name: "How the numbers are made" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Income-tax Act, 2025, as amended by the Finance Act, 2026" })).toBeVisible();
});
