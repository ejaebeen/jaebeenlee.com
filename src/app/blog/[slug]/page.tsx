import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatDate,
  getPostBySlug,
  getPostMetaBySlug,
  getPostSlugs,
  slugifyCategory,
} from "@/lib/content";

export const dynamicParams = false;

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams(): Array<{ slug: string }> {
  return getPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostMetaBySlug(slug);
  if (!post) {
    return { title: "Post not found" };
  }

  return {
    title: post.title,
    description: post.summary,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? post.publishedAt,
      tags: post.tags,
      url: `/blog/${post.slug}`,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    notFound();
  }

  return (
    <article className="space-y-8">
      <div className="space-y-4 border-b border-border pb-6">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 font-mono text-xs text-muted"
        >
          <Link href="/blog" className="transition-colors hover:text-fg">
            Blog
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/blog#${slugifyCategory(post.category)}`}
            className="transition-colors hover:text-fg"
          >
            {post.category}
          </Link>
        </nav>
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-fg">
            {post.title}
          </h1>
          <p className="text-sm leading-relaxed text-muted">{post.summary}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs text-muted">
          <time dateTime={post.publishedAt}>
            {formatDate(post.publishedAt)}
          </time>
          <span>{post.readingTimeMinutes} min read</span>
          {post.tags.length > 0 ? <span>{post.tags.join(" · ")}</span> : null}
        </div>
      </div>

      <div className="prose">{post.content}</div>
    </article>
  );
}
