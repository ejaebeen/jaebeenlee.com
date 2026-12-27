import Link from "next/link";
import {
  formatDate,
  getFeaturedPosts,
  getFeaturedProjects,
} from "@/lib/content";
import { siteConfig } from "@/lib/site";

export default function HomePage() {
  const featuredProjects = getFeaturedProjects(3);
  const latestPosts = getFeaturedPosts(3);

  return (
    <div className="space-y-14">
      <section className="space-y-5">
        <h1 className="text-2xl font-semibold tracking-tight text-fg">
          {siteConfig.name}
        </h1>
        <p className="text-[0.9375rem] leading-relaxed text-muted">
          I build reliable AI systems and software infrastructure. Currently
          focused on AI systems engineering — deterministic agent workflows,
          typed tool boundaries, and repeatable evaluation harnesses.
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm text-muted">
          <a
            href={siteConfig.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-border underline-offset-4 transition-colors hover:text-fg hover:decoration-fg"
          >
            GitHub
          </a>
          <a
            href={siteConfig.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-border underline-offset-4 transition-colors hover:text-fg hover:decoration-fg"
          >
            LinkedIn
          </a>
          <a
            href={siteConfig.links.email}
            className="underline decoration-border underline-offset-4 transition-colors hover:text-fg hover:decoration-fg"
          >
            Email
          </a>
          <Link
            href={siteConfig.links.rss}
            className="underline decoration-border underline-offset-4 transition-colors hover:text-fg hover:decoration-fg"
          >
            RSS
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-border pb-2">
          <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
            Featured Projects
          </h2>
          <Link
            href="/projects"
            className="text-xs text-muted transition-colors hover:text-fg"
          >
            View all &rarr;
          </Link>
        </div>
        <ul className="divide-y divide-border">
          {featuredProjects.map((project) => (
            <li key={project.slug} className="py-4 first:pt-2 last:pb-0">
              <Link
                href={`/projects/${project.slug}`}
                className="group block space-y-1.5"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm font-medium text-fg underline-offset-4 group-hover:underline">
                    {project.title}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted">
                    {project.status}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-muted">
                  {project.summary}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-border pb-2">
          <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
            Latest Writing
          </h2>
          <Link
            href="/blog"
            className="text-xs text-muted transition-colors hover:text-fg"
          >
            View all &rarr;
          </Link>
        </div>
        <ul className="divide-y divide-border">
          {latestPosts.map((post) => (
            <li key={post.slug} className="py-4 first:pt-2 last:pb-0">
              <Link
                href={`/blog/${post.slug}`}
                className="group block space-y-1.5"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm font-medium text-fg underline-offset-4 group-hover:underline">
                    {post.title}
                  </span>
                  <time
                    dateTime={post.publishedAt}
                    className="shrink-0 font-mono text-xs text-muted"
                  >
                    {formatDate(post.publishedAt)}
                  </time>
                </div>
                <p className="text-sm leading-relaxed text-muted">
                  {post.summary}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
