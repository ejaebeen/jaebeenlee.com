import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="border-b border-border py-6">
      <nav
        aria-label="Primary"
        className="flex items-center justify-between gap-4"
      >
        <Link
          href="/"
          className="text-sm font-semibold tracking-tight text-fg transition-opacity hover:opacity-75"
        >
          {siteConfig.name}
        </Link>
        <div className="flex items-center gap-5 text-sm text-muted">
          <Link
            href="/projects"
            className="transition-colors hover:text-fg"
          >
            Projects
          </Link>
          <Link
            href="/blog"
            className="transition-colors hover:text-fg"
          >
            Blog
          </Link>
        </div>
      </nav>
    </header>
  );
}
