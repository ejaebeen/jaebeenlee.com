import type { Metadata } from "next";
import Link from "next/link";
import {
  formatDate,
  getAllPosts,
  groupPostsByCategory,
} from "@/lib/content";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Technical notes and essays on AI systems engineering, agentic workflows, and software reliability.",
  alternates: {
    canonical: "/blog",
  },
};

export default function BlogPage() {
  const posts = getAllPosts();
  const categoryGroups = groupPostsByCategory(posts);

  return (
    <div className="space-y-10">
      <header className="space-y-3 border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-fg">Blog</h1>
        <p className="text-sm leading-relaxed text-muted">
          Notes on AI systems engineering, evaluation, and building dependable
          software. Looking for AI-driven articles that may later graduate here?
          See{" "}
          <Link
            href="/sloppie"
            className="font-mono text-xs text-fg underline decoration-border underline-offset-4 transition-colors hover:decoration-fg"
          >
            /sloppie
          </Link>
          .
        </p>
      </header>

      {categoryGroups.length === 0 ? (
        <p className="text-sm text-muted">Coming soon.</p>
      ) : (
        <>
          <nav
            aria-label="Category index"
            className="rounded-md border border-border bg-surface/60 px-4 py-3.5"
          >
            <p className="text-xs font-medium tracking-wide text-muted uppercase">
              Contents
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {categoryGroups.map((group) => (
                <li key={group.slug}>
                  <a
                    href={`#${group.slug}`}
                    className="inline-flex items-baseline gap-1.5 text-fg underline decoration-border underline-offset-4 transition-colors hover:decoration-fg"
                  >
                    <span>{group.name}</span>
                    <span className="font-mono text-xs text-muted">
                      ({group.count})
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-12">
            {categoryGroups.map((group) => (
              <section
                key={group.slug}
                id={group.slug}
                aria-labelledby={`category-${group.slug}`}
                className="scroll-mt-20 space-y-4"
              >
                <div className="flex items-baseline justify-between border-b border-border pb-2">
                  <h2
                    id={`category-${group.slug}`}
                    className="text-xs font-medium tracking-wide text-muted uppercase"
                  >
                    {group.name}
                  </h2>
                  <span className="font-mono text-xs text-muted">
                    {group.count} {group.count === 1 ? "post" : "posts"}
                  </span>
                </div>
                <ul className="divide-y divide-border">
                  {group.posts.map((post) => (
                    <li key={post.slug} className="py-5 first:pt-1 last:pb-0">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="group block space-y-2"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-base font-medium text-fg underline-offset-4 group-hover:underline">
                            {post.title}
                          </h3>
                          <div className="flex items-center gap-3 font-mono text-xs text-muted">
                            <time dateTime={post.publishedAt}>
                              {formatDate(post.publishedAt)}
                            </time>
                            <span>{post.readingTimeMinutes} min read</span>
                          </div>
                        </div>
                        <p className="text-sm leading-relaxed text-muted">
                          {post.summary}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
