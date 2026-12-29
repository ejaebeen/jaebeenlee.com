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

test("home page renders role bio, featured projects placeholder, latest writing, and links with zero errors", async ({
  page,
}) => {
  const { consoleErrors, pageErrors } = attachErrorListeners(page);

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  await expect(
    page.getByRole("heading", { level: 1, name: "Jaebeen Lee" }),
  ).toBeVisible();
  await expect(
    page.getByText("Vice President, AI Engineer at Sona Asset Management", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("I build reliable AI systems and software infrastructure."),
  ).toHaveCount(0);

  const featuredSection = page
    .locator("main section")
    .filter({ has: page.getByRole("heading", { name: "Featured Projects" }) });
  await expect(featuredSection.getByText("Coming soon.")).toBeVisible();

  const writingSection = page
    .locator("main section")
    .filter({ has: page.getByRole("heading", { name: "Latest Writing" }) });
  await expect(writingSection.getByText("Coming soon.")).toHaveCount(0);
  const latestPostLink = writingSection.locator(
    'a[href="/blog/cheap-dual-agent-dev-setup"]',
  );
  await expect(latestPostLink).toBeVisible();
  await expect(latestPostLink).toContainText(
    "My Cheap, Dual-Agent Development Setup",
  );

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

test("navigates to /projects and renders empty coming-soon state", async ({
  page,
}) => {
  const { consoleErrors, pageErrors } = attachErrorListeners(page);

  await page.goto("/");
  await page.locator('header a[href="/projects"]').click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Projects" }),
  ).toBeVisible();
  await expect(page.getByText("Coming soon.")).toBeVisible();
  await expect(page.locator('main a[href^="/projects/"]')).toHaveCount(0);

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("navigates to /blog, lists Agentic Workflows category, and renders post cleanly", async ({
  page,
}) => {
  const { consoleErrors, pageErrors } = attachErrorListeners(page);

  await page.goto("/");
  await page.locator('header a[href="/blog"]').click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Blog" }),
  ).toBeVisible();
  await expect(page.getByText("Coming soon.")).toHaveCount(0);
  await expect(page.locator('main a[href="/sloppie"]')).toBeVisible();

  const categoryIndex = page.locator('nav[aria-label="Category index"]');
  await expect(categoryIndex).toBeVisible();
  await expect(categoryIndex.locator('a[href="#agentic-workflows"]')).toContainText(
    "Agentic Workflows",
  );

  const postLink = page.locator(
    '#agentic-workflows a[href="/blog/cheap-dual-agent-dev-setup"]',
  );
  await expect(postLink).toBeVisible();
  await expect(postLink).toContainText("My Cheap, Dual-Agent Development Setup");

  await postLink.click();
  await expect(page).toHaveURL(/\/blog\/cheap-dual-agent-dev-setup$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "My Cheap, Dual-Agent Development Setup",
    }),
  ).toBeVisible();
  await expect(
    page
      .locator('nav[aria-label="Breadcrumb"] a[href="/blog#agentic-workflows"]'),
  ).toContainText("Agentic Workflows");
  await expect(
    page
      .locator('article a[href="https://github.com/ejaebeen/jl-agent-kit"]')
      .first(),
  ).toBeVisible();
  await expect(
    page
      .locator('article a[href="https://github.com/croffasia/itsaplan"]')
      .first(),
  ).toBeVisible();
  await expect(
    page
      .locator('article a[href="https://github.com/herdrdev/herdr-app"]')
      .first(),
  ).toBeVisible();

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("navigates to /sloppie, filters entries client-side, and renders detail page with noindex", async ({
  page,
}) => {
  const { consoleErrors, pageErrors } = attachErrorListeners(page);

  await page.goto("/");
  await page.locator('header a[href="/sloppie"]').click();
  await expect(page).toHaveURL(/\/sloppie$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Sloppie" }),
  ).toBeVisible();
  await expect(
    page.locator('meta[name="robots"][content="noindex, follow"]'),
  ).toHaveCount(1);

  const entryLink = page.locator(
    'main a[href="/sloppie/graphiti-vs-flat-pgvector"]',
  );
  await expect(entryLink).toBeVisible();
  await expect(entryLink).toContainText(
    "Graphiti vs flat pgvector for research notes",
  );
  await expect(entryLink).toContainText("qwen2.5-coder / frontier-tbd");
  await expect(entryLink).toContainText("discarded");
  await expect(entryLink).toContainText(
    "Good outline, invented two config flags.",
  );

  await page.getByRole("button", { name: /^kept\b/ }).click();
  await expect(entryLink).toHaveCount(0);
  await expect(
    page.getByText("No entries match the current filters."),
  ).toBeVisible();

  await page.getByRole("button", { name: /^discarded\b/ }).click();
  await expect(entryLink).toBeVisible();

  await page
    .getByLabel("Filter by model")
    .selectOption("qwen2.5-coder / frontier-tbd");
  await expect(entryLink).toBeVisible();

  await entryLink.click();
  await expect(page).toHaveURL(/\/sloppie\/graphiti-vs-flat-pgvector$/);
  await expect(
    page.locator('meta[name="robots"][content="noindex, follow"]'),
  ).toHaveCount(1);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Graphiti vs flat pgvector for research notes",
    }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Prompt" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Copy prompt" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Raw AI Output/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Margin Note" }),
  ).toBeVisible();
  await expect(page.getByText("local-cli")).toBeVisible();

  await page.getByRole("link", { name: /All sloppie logs/ }).click();
  await expect(page).toHaveURL(/\/sloppie$/);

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
  expect(sitemapXml).toContain("https://jaebeenlee.com/projects");
  expect(sitemapXml).toContain("https://jaebeenlee.com/blog");
  expect(sitemapXml).toContain(
    "https://jaebeenlee.com/blog/cheap-dual-agent-dev-setup",
  );
  expect(sitemapXml).not.toContain("/sloppie");
  expect(sitemapXml).not.toContain("/projects/eval-harness-v1");
  expect(sitemapXml).not.toContain("/blog/deterministic-agent-workflows");

  const robotsRes = await request.get("/robots.txt");
  expect(robotsRes.status()).toBe(200);
  const robotsTxt = await robotsRes.text();
  expect(robotsTxt).toContain("Sitemap: https://jaebeenlee.com/sitemap.xml");

  const rssRes = await request.get("/rss.xml");
  expect(rssRes.status()).toBe(200);
  const rssXml = await rssRes.text();
  expect(rssXml).toContain('<rss version="2.0"');
  expect(rssXml).toContain(
    "Vice President, AI Engineer at Sona Asset Management",
  );
  expect(rssXml).toContain("<item>");
  expect(rssXml).toContain("My Cheap, Dual-Agent Development Setup");
  expect(rssXml).toContain(
    "https://jaebeenlee.com/blog/cheap-dual-agent-dev-setup",
  );
  expect(rssXml).not.toContain("/sloppie");
});

for (const missingPath of [
  "/blog/nonexistent-post",
  "/projects/nonexistent-project",
  "/sloppie/nonexistent-entry",
  "/blog/deterministic-agent-workflows",
  "/projects/eval-harness-v1",
]) {
  test(`unknown or removed route ${missingPath} returns 404`, async ({
    page,
  }) => {
    const response = await page.goto(missingPath);
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();
  });
}
