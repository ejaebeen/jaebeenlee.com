import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatDate,
  getProjectBySlug,
  getProjectMetaBySlug,
  getProjectSlugs,
} from "@/lib/content";

export const dynamicParams = false;

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams(): Array<{ slug: string }> {
  return getProjectSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectMetaBySlug(slug);
  if (!project) {
    return { title: "Project not found" };
  }

  return {
    title: project.title,
    description: project.summary,
    alternates: {
      canonical: `/projects/${project.slug}`,
    },
    openGraph: {
      type: "article",
      title: project.title,
      description: project.summary,
      publishedTime: project.publishedAt,
      url: `/projects/${project.slug}`,
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) {
    notFound();
  }

  return (
    <article className="space-y-8">
      <div className="space-y-4 border-b border-border pb-6">
        <Link
          href="/projects"
          className="inline-block text-xs text-muted transition-colors hover:text-fg"
        >
          &larr; All projects
        </Link>
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-fg">
            {project.title}
          </h1>
          <p className="text-sm leading-relaxed text-muted">
            {project.summary}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 pt-2 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-muted">Date</dt>
            <dd className="mt-0.5 font-mono text-fg">
              <time dateTime={project.publishedAt}>
                {formatDate(project.publishedAt)}
              </time>
            </dd>
          </div>
          <div>
            <dt className="text-muted">Role</dt>
            <dd className="mt-0.5 text-fg">{project.role}</dd>
          </div>
          <div>
            <dt className="text-muted">Status</dt>
            <dd className="mt-0.5 font-mono text-fg">{project.status}</dd>
          </div>
        </dl>
        {project.stack.length > 0 || project.repoUrl || project.liveUrl ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            {project.stack.length > 0 ? (
              <p className="font-mono text-muted">
                {project.stack.join(" · ")}
              </p>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-4">
              {project.repoUrl ? (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-fg underline decoration-border underline-offset-4 transition-colors hover:decoration-fg"
                >
                  Source &nearr;
                </a>
              ) : null}
              {project.liveUrl ? (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-fg underline decoration-border underline-offset-4 transition-colors hover:decoration-fg"
                >
                  Live &nearr;
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <div className="prose">{project.content}</div>
    </article>
  );
}
