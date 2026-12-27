import type { Metadata } from "next";
import Link from "next/link";
import { formatDate, getAllProjects } from "@/lib/content";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Engineering case studies and systems work in AI infrastructure, evaluation, and reliable software.",
  alternates: {
    canonical: "/projects",
  },
};

export default function ProjectsPage() {
  const projects = getAllProjects();

  return (
    <div className="space-y-10">
      <header className="space-y-3 border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-fg">
          Projects
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Selected systems work and engineering case studies.
        </p>
      </header>

      {projects.length === 0 ? (
        <p className="text-sm text-muted">Coming soon.</p>
      ) : (
        <ul className="divide-y divide-border">
          {projects.map((project) => (
            <li key={project.slug} className="py-5 first:pt-0">
              <Link
                href={`/projects/${project.slug}`}
                className="group block space-y-2"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-medium text-fg underline-offset-4 group-hover:underline">
                    {project.title}
                  </h2>
                  <div className="flex items-center gap-3 font-mono text-xs text-muted">
                    <span>{project.status}</span>
                    <time dateTime={project.publishedAt}>
                      {formatDate(project.publishedAt)}
                    </time>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-muted">
                  {project.summary}
                </p>
                {project.stack.length > 0 ? (
                  <p className="font-mono text-xs text-muted">
                    {project.stack.join(" · ")}
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
