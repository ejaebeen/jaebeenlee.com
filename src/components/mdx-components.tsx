import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

function MdxAnchor({
  href = "",
  children,
  ...props
}: ComponentPropsWithoutRef<"a">) {
  const isInternal = href.startsWith("/") || href.startsWith("#");

  if (isInternal) {
    return (
      <Link href={href} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  );
}

function MdxCode({
  className,
  ...props
}: ComponentPropsWithoutRef<"code"> & {
  "data-theme"?: string;
  "data-language"?: string;
}) {
  const isBlockCode =
    Boolean(props["data-theme"]) ||
    Boolean(props["data-language"]) ||
    Boolean(className?.includes("language-"));

  if (isBlockCode) {
    return <code className={className} {...props} />;
  }

  return (
    <code
      className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[0.82em] text-fg"
      {...props}
    />
  );
}

export const mdxComponents: MDXComponents = {
  h2: ({ className, ...props }) => (
    <h2
      className={["scroll-mt-20", className].filter(Boolean).join(" ")}
      {...props}
    />
  ),
  h3: ({ className, ...props }) => (
    <h3
      className={["scroll-mt-20", className].filter(Boolean).join(" ")}
      {...props}
    />
  ),
  h4: ({ className, ...props }) => (
    <h4
      className={["scroll-mt-20", className].filter(Boolean).join(" ")}
      {...props}
    />
  ),
  a: MdxAnchor,
  table: (props) => (
    <div className="my-6 overflow-x-auto rounded border border-border">
      <table
        className="m-0 w-full border-collapse text-left text-sm"
        {...props}
      />
    </div>
  ),
  thead: (props) => <thead className="bg-surface" {...props} />,
  tbody: (props) => <tbody className="divide-y divide-border" {...props} />,
  th: (props) => (
    <th
      className="border-b border-border px-3 py-2 text-xs font-medium tracking-wide text-muted uppercase"
      {...props}
    />
  ),
  td: (props) => <td className="px-3 py-2 align-top text-fg" {...props} />,
  blockquote: (props) => (
    <blockquote
      className="my-6 border-l-2 border-border pl-4 text-muted"
      {...props}
    />
  ),
  hr: (props) => <hr className="my-10 border-t border-border" {...props} />,
  pre: (props) => (
    <pre
      className="my-6 overflow-x-auto rounded-md border border-border bg-surface px-4 py-3.5 font-mono text-[0.8125rem] leading-relaxed"
      {...props}
    />
  ),
  code: MdxCode,
};
