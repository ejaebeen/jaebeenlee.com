import { expect, test, type Page } from "@playwright/test";

function attachErrorListeners(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  return { consoleErrors, pageErrors };
}

test("home page renders editorial intro, sections, and bio links with zero errors", async ({
  page,
}) => {
  const { consoleErrors, pageErrors } = attachErrorListeners(page);

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  await expect(
    page.getByRole("heading", { level: 1, name: "Jaebeen Lee" }),
  ).toBeVisible();
  await expect(page.getByText(/AI systems engineering/i)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Featured Projects" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Latest Writing" }),
  ).toBeVisible();

  await expect(
    page.locator('main a[href="https://github.com/ejaebeen"]'),
  ).toBeVisible();
  await expect(
    page.locator('main a[href="https://www.linkedin.com/in/jaebeen-lee-35017bb0/"]'),
  ).toBeVisible();
  await expect(
    page.locator('main a[href="mailto:hello@jaebeenlee.com"]'),
  ).toBeVisible();
  await expect(page.locator('main a[href="/rss.xml"]')).toBeVisible();

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("navigates to /projects and renders seeded MDX case study", async ({
  page,
}) => {
  const { consoleErrors, pageErrors } = attachErrorListeners(page);

  await page.goto("/");
  await page.locator('header a[href="/projects"]').click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Projects" }),
  ).toBeVisible();

  await page.locator('main a[href="/projects/eval-harness-v1"]').click();
  await expect(page).toHaveURL(/\/projects\/eval-harness-v1$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Eval Harness v1" }),
  ).toBeVisible();

  await expect(page.locator("article h2[id]").first()).toBeVisible();
  await expect(page.locator("article table")).toBeVisible();
  await expect(page.locator("article ul").first()).toBeVisible();
  await expect(page.locator("article ol").first()).toBeVisible();
  await expect(
    page.locator("article pre code[data-theme]").first(),
  ).toBeVisible();

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("navigates to /blog and renders seeded MDX post", async ({ page }) => {
  const { consoleErrors, pageErrors } = attachErrorListeners(page);

  await page.goto("/");
  await page.locator('header a[href="/blog"]').click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Blog" }),
  ).toBeVisible();

  await page
    .locator('main a[href="/blog/deterministic-agent-workflows"]')
    .click();
  await expect(page).toHaveURL(/\/blog\/deterministic-agent-workflows$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Designing Deterministic Agent Workflows",
    }),
  ).toBeVisible();

  await expect(page.locator("article h2[id]").first()).toBeVisible();
  await expect(page.locator("article table")).toBeVisible();
  await expect(page.locator("article ul").first()).toBeVisible();
  await expect(page.locator("article ol").first()).toBeVisible();
  await expect(
    page.locator("article pre code[data-theme]").first(),
  ).toBeVisible();

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("metadata endpoints return 200 with expected content", async ({
  request,
}) => {
  const sitemapRes = await request.get("/sitemap.xml");
  expect(sitemapRes.status()).toBe(200);
  const sitemapXml = await sitemapRes.text();
  expect(sitemapXml).toContain("https://jaebeenlee.com");
  expect(sitemapXml).toContain("/projects/eval-harness-v1");
  expect(sitemapXml).toContain("/blog/deterministic-agent-workflows");

  const robotsRes = await request.get("/robots.txt");
  expect(robotsRes.status()).toBe(200);
  const robotsTxt = await robotsRes.text();
  expect(robotsTxt).toContain("Sitemap: https://jaebeenlee.com/sitemap.xml");

  const rssRes = await request.get("/rss.xml");
  expect(rssRes.status()).toBe(200);
  const rssXml = await rssRes.text();
  expect(rssXml).toContain('<rss version="2.0"');
  expect(rssXml).toContain("https://jaebeenlee.com/blog/deterministic-agent-workflows");
});

test("unknown blog slug returns 404", async ({ page }) => {
  const response = await page.goto("/blog/nonexistent-post");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeVisible();
});
