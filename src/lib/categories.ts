export const DEFAULT_POST_CATEGORY = "General";

export interface CategorizablePost {
  slug: string;
  publishedAt: string;
  category?: string;
}

export interface CategoryGroup<T extends CategorizablePost = CategorizablePost> {
  name: string;
  slug: string;
  count: number;
  posts: T[];
}

export function slugifyCategory(category: string): string {
  const slug = category
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug.length > 0 ? slug : "category";
}

export function groupPostsByCategory<T extends CategorizablePost>(
  posts: readonly T[],
): CategoryGroup<T>[] {
  if (posts.length === 0) {
    return [];
  }

  const buckets = new Map<string, T[]>();

  for (const post of posts) {
    const rawCategory = post.category?.trim();
    const categoryName =
      rawCategory && rawCategory.length > 0
        ? rawCategory
        : DEFAULT_POST_CATEGORY;

    const bucket = buckets.get(categoryName);
    if (bucket) {
      bucket.push(post);
    } else {
      buckets.set(categoryName, [post]);
    }
  }

  const sortedNames = Array.from(buckets.keys()).sort(
    (a, b) =>
      a.localeCompare(b, "en", { sensitivity: "base" }) || a.localeCompare(b),
  );

  const usedSlugs = new Set<string>();

  return sortedNames.map((name) => {
    const groupPosts = (buckets.get(name) ?? []).slice().sort((a, b) => {
      return (
        b.publishedAt.localeCompare(a.publishedAt) ||
        a.slug.localeCompare(b.slug)
      );
    });

    const baseSlug = slugifyCategory(name);
    let slug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    usedSlugs.add(slug);

    return {
      name,
      slug,
      count: groupPosts.length,
      posts: groupPosts,
    };
  });
}
