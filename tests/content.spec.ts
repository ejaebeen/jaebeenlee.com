import { expect, test } from "@playwright/test";
import {
  DEFAULT_POST_CATEGORY,
  groupPostsByCategory,
  slugifyCategory,
  type CategorizablePost,
} from "../src/lib/categories";
import {
  filterSloppieEntries,
  getDistinctSloppieModels,
  parseSloppieFrontmatter,
  parseSloppieSections,
  sortSloppieEntries,
  type SloppieMeta,
} from "../src/lib/sloppie";

test("slugifyCategory creates URL-safe anchor slugs with fallback", () => {
  expect(slugifyCategory("AI Systems")).toBe("ai-systems");
  expect(slugifyCategory("  Eval & Observability!  ")).toBe(
    "eval-observability",
  );
  expect(slugifyCategory("Café Notes")).toBe("cafe-notes");
  expect(slugifyCategory("!!!")).toBe("category");
  expect(slugifyCategory("   ")).toBe("category");
});

test("groupPostsByCategory returns empty array for empty input", () => {
  expect(groupPostsByCategory([])).toEqual([]);
});

test("groupPostsByCategory defaults missing and whitespace categories to General", () => {
  const posts: CategorizablePost[] = [
    { slug: "no-category", publishedAt: "2026-01-01" },
    { slug: "blank-category", publishedAt: "2026-02-01", category: "   " },
  ];

  const groups = groupPostsByCategory(posts);
  expect(groups).toHaveLength(1);
  const first = groups[0];
  expect(first).toBeDefined();
  expect(first?.name).toBe(DEFAULT_POST_CATEGORY);
  expect(first?.slug).toBe("general");
  expect(first?.count).toBe(2);
  expect(first?.posts.map((p) => p.slug)).toEqual([
    "blank-category",
    "no-category",
  ]);
});

test("groupPostsByCategory sorts groups alphabetically and posts newest-first without mutating input", () => {
  const posts: CategorizablePost[] = [
    { slug: "systems-old", publishedAt: "2025-05-01", category: "Systems" },
    { slug: "agents-b", publishedAt: "2026-03-01", category: "Agents" },
    { slug: "agents-a", publishedAt: "2026-03-01", category: "Agents" },
    { slug: "eval-post", publishedAt: "2025-11-10", category: "evaluations" },
    { slug: "systems-new", publishedAt: "2026-04-12", category: "  Systems  " },
    { slug: "uncategorized", publishedAt: "2026-01-15" },
  ];
  const snapshot = posts.map((post) => ({ ...post }));

  const groups = groupPostsByCategory(posts);

  expect(posts).toEqual(snapshot);
  expect(groups.map((g) => ({ name: g.name, slug: g.slug, count: g.count }))).toEqual([
    { name: "Agents", slug: "agents", count: 2 },
    { name: "evaluations", slug: "evaluations", count: 1 },
    { name: "General", slug: "general", count: 1 },
    { name: "Systems", slug: "systems", count: 2 },
  ]);

  expect(groups[0]?.posts.map((p) => p.slug)).toEqual(["agents-a", "agents-b"]);
  expect(groups[3]?.posts.map((p) => p.slug)).toEqual([
    "systems-new",
    "systems-old",
  ]);
});

test("groupPostsByCategory deduplicates colliding category anchor slugs", () => {
  const posts: CategorizablePost[] = [
    { slug: "cpp-post", publishedAt: "2026-02-01", category: "C++" },
    { slug: "c-post", publishedAt: "2026-01-01", category: "C" },
  ];

  const groups = groupPostsByCategory(posts);
  expect(groups.map((g) => ({ name: g.name, slug: g.slug }))).toEqual([
    { name: "C", slug: "c" },
    { name: "C++", slug: "c-2" },
  ]);
});

test("parseSloppieFrontmatter accepts quoted and Date values plus optional setup and tags", () => {
  const fromDate = parseSloppieFrontmatter(
    {
      title: "  Graphiti vs flat pgvector  ",
      date: new Date("2026-12-27T00:00:00.000Z"),
      model: "qwen2.5-coder / frontier-tbd",
      status: "discarded",
      verdict: "Good outline, invented two config flags.",
      tags: ["retrieval", "  memory "],
      setup: {
        harness: "local-cli",
        temperature: 0.2,
        thinking: false,
      },
    },
    "graphiti-vs-flat-pgvector",
    "content/sloppie/graphiti-vs-flat-pgvector.md",
  );

  expect(fromDate).toEqual({
    slug: "graphiti-vs-flat-pgvector",
    title: "Graphiti vs flat pgvector",
    date: "2026-12-27",
    model: "qwen2.5-coder / frontier-tbd",
    status: "discarded",
    verdict: "Good outline, invented two config flags.",
    tags: ["retrieval", "memory"],
    setup: {
      harness: "local-cli",
      temperature: "0.2",
      thinking: "false",
    },
  });

  const minimal = parseSloppieFrontmatter(
    {
      title: "Minimal entry",
      date: "2026-11-05",
      model: "claude-sonnet-4-6",
      status: "kept",
      verdict: "Held up verbatim.",
    },
    "minimal-entry",
    "content/sloppie/minimal-entry.md",
  );

  expect(minimal).toEqual({
    slug: "minimal-entry",
    title: "Minimal entry",
    date: "2026-11-05",
    model: "claude-sonnet-4-6",
    status: "kept",
    verdict: "Held up verbatim.",
    tags: [],
  });
});

test("parseSloppieFrontmatter rejects invalid status, non-calendar date, and bad setup", () => {
  const base = {
    title: "Test",
    date: "2026-12-27",
    model: "gpt-5",
    status: "kept",
    verdict: "Solid.",
  };

  expect(() =>
    parseSloppieFrontmatter({ ...base, status: "maybe" }, "s", "f.md"),
  ).toThrow(/Invalid "status"/);

  expect(() =>
    parseSloppieFrontmatter({ ...base, date: "2026-02-31" }, "s", "f.md"),
  ).toThrow(/Invalid "date"/);

  expect(() =>
    parseSloppieFrontmatter({ ...base, setup: ["not-a-map"] }, "s", "f.md"),
  ).toThrow(/Expected "setup"/);

  expect(() =>
    parseSloppieFrontmatter(
      { ...base, setup: new Date("2026-12-27T00:00:00.000Z") },
      "s",
      "f.md",
    ),
  ).toThrow(/Expected "setup"/);
});

test("parseSloppieSections splits Prompt, Output, and optional Note while ignoring fenced headings and nested H2s", () => {
  const body = [
    "## Prompt",
    "Compare A and B.",
    "",
    "## Output",
    "## Tradeoffs",
    "```inline code span``` should not open a fence.",
    "Here is a markdown snippet:",
    "```md",
    "## Note",
    "Not actually the margin note!",
    "```",
    "",
    "## Note",
    "Human takeaway here.",
  ].join("\n");

  const sections = parseSloppieSections(body, "test.md");
  expect(sections.prompt).toBe("Compare A and B.");
  expect(sections.output).toContain("## Tradeoffs");
  expect(sections.output).toContain("## Note\nNot actually the margin note!");
  expect(sections.note).toBe("Human takeaway here.");

  const withoutNote = parseSloppieSections(
    "## Prompt\nAsk.\n\n## Output\nAnswer.",
    "no-note.md",
  );
  expect(withoutNote).toEqual({
    prompt: "Ask.",
    output: "Answer.",
  });

  expect(() =>
    parseSloppieSections("## Prompt\nOnly prompt.", "missing-output.md"),
  ).toThrow(/Missing or empty "## Output"/);
});

test("sortSloppieEntries, getDistinctSloppieModels, and filterSloppieEntries work cleanly", () => {
  const entries: SloppieMeta[] = [
    {
      slug: "older",
      title: "Older",
      date: "2026-10-01",
      model: "model-b",
      status: "kept",
      verdict: "Good.",
      tags: [],
    },
    {
      slug: "newer-b",
      title: "Newer B",
      date: "2026-12-27",
      model: "model-a",
      status: "salvaged",
      verdict: "Mostly good.",
      tags: [],
    },
    {
      slug: "newer-a",
      title: "Newer A",
      date: "2026-12-27",
      model: "model-b",
      status: "discarded",
      verdict: "Hallucinated.",
      tags: [],
    },
  ];

  expect(sortSloppieEntries(entries).map((e) => e.slug)).toEqual([
    "newer-a",
    "newer-b",
    "older",
  ]);
  expect(getDistinctSloppieModels(entries)).toEqual(["model-a", "model-b"]);
  expect(
    filterSloppieEntries(entries, { status: "salvaged", model: "model-a" }).map(
      (e) => e.slug,
    ),
  ).toEqual(["newer-b"]);
  expect(
    filterSloppieEntries(entries, { status: "refuted", model: "all" }),
  ).toEqual([]);
});
