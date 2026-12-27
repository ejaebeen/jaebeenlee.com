import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border py-8 text-xs text-muted">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <a
            href={siteConfig.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-fg"
          >
            GitHub
          </a>
          <a
            href={siteConfig.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-fg"
          >
            LinkedIn
          </a>
          <a
            href={siteConfig.links.email}
            className="transition-colors hover:text-fg"
          >
            {siteConfig.email}
          </a>
          <Link
            href={siteConfig.links.rss}
            className="transition-colors hover:text-fg"
          >
            RSS
          </Link>
        </div>
        <p>&copy; {new Date().getUTCFullYear()} {siteConfig.name}</p>
      </div>
    </footer>
  );
}
