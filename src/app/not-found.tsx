import Link from "next/link";

export default function NotFound() {
  return (
    <section className="space-y-4">
      <p className="font-mono text-xs text-muted">404</p>
      <h1 className="text-2xl font-semibold tracking-tight text-fg">
        Page not found
      </h1>
      <p className="text-sm leading-relaxed text-muted">
        The page you requested does not exist or may have moved.
      </p>
      <div className="pt-2">
        <Link
          href="/"
          className="text-sm text-fg underline decoration-border underline-offset-4 transition-colors hover:decoration-fg"
        >
          &larr; Back home
        </Link>
      </div>
    </section>
  );
}
