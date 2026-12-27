import type { Metadata } from "next";
import Link from "next/link";
import { formatDate, getAllPosts } from "@/lib/content";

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

  return (
    <div className="space-y-10">
      <header className="space-y-3 border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-fg">Blog</h1>
        <p className="text-sm leading-relaxed text-muted">
          Notes on AI systems engineering, evaluation, and building dependable
          software.
        </p>
      </header>

      <ul className="divide-y divide-border">
        {posts.map((post) => (
          <li key={post.slug} className="py-5 first:pt-0">
            <Link
              href={`/blog/${post.slug}`}
              className="group block space-y-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-medium text-fg underline-offset-4 group-hover:underline">
                  {post.title}
                </h2>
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
    </div>
  );
}
