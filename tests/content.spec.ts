import { expect, test } from "@playwright/test";
import {
  DEFAULT_POST_CATEGORY,
  groupPostsByCategory,
  slugifyCategory,
  type CategorizablePost,
} from "../src/lib/categories";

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
