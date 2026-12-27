import { evaluate } from "@mdx-js/mdx";
import matter from "gray-matter";
import fs from "node:fs";
import path from "node:path";
import { createElement, type ReactElement } from "react";
import * as jsxRuntime from "react/jsx-runtime";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { mdxComponents } from "@/components/mdx-components";
import {
  DEFAULT_POST_CATEGORY,
  groupPostsByCategory,
  slugifyCategory,
  type CategoryGroup,
} from "@/lib/categories";
import {
  SLOPPIE_STATUSES,
  filterSloppieEntries,
  getDistinctSloppieModels,
  parseSloppieFrontmatter,
  parseSloppieSections,
  sortSloppieEntries,
  type SloppieFilter,
  type SloppieMeta,
  type SloppieSections,
  type SloppieStatus,
  type SloppieStatusFilter,
} from "@/lib/sloppie";

export {
  DEFAULT_POST_CATEGORY,
  SLOPPIE_STATUSES,
  filterSloppieEntries,
  getDistinctSloppieModels,
  groupPostsByCategory,
  parseSloppieFrontmatter,
  parseSloppieSections,
  slugifyCategory,
  sortSloppieEntries,
  type CategoryGroup,
  type SloppieFilter,
  type SloppieMeta,
  type SloppieSections,
  type SloppieStatus,
  type SloppieStatusFilter,
};

const CONTENT_ROOT = path.join(process.cwd(), "content");
const POSTS_DIR = path.join(CONTENT_ROOT, "posts");
const PROJECTS_DIR = path.join(CONTENT_ROOT, "projects");
const SLOPPIE_DIR = path.join(CONTENT_ROOT, "sloppie");
const SLUG_PATTERN = /^[a-z0-9-]+$/;

export interface PostMeta {
  slug: string;
  title: string;
  summary: string;
  category: string;
  publishedAt: string;
  updatedAt?: string;
  tags: string[];
  featured: boolean;
  readingTimeMinutes: number;
}

export interface PostEntry extends PostMeta {
  content: ReactElement;
}

export interface ProjectMeta {
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  role: string;
  status: string;
  stack: string[];
  featured: boolean;
  repoUrl?: string;
  liveUrl?: string;
}

export interface ProjectEntry extends ProjectMeta {
  content: ReactElement;
}

export interface SloppieEntry extends SloppieMeta {
  prompt: string;
  output: ReactElement;
  note?: ReactElement;
}

function assertValidSlug(slug: string, label: string): void {
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(`Invalid ${label} slug "${slug}". Expected /^[a-z0-9-]+$/.`);
  }
}

function normalizeDate(value: unknown, field: string, filePath: string): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new Error(`Invalid Date in "${field}" of ${filePath}`);
    }
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const trimmed = value.trim();
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error(`Invalid date string "${trimmed}" in "${field}" of ${filePath}`);
    }
    return /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? trimmed
      : parsed.toISOString().slice(0, 10);
  }
  throw new Error(`Missing or invalid "${field}" in frontmatter of ${filePath}`);
}

function requireString(value: unknown, field: string, filePath: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Missing or invalid "${field}" in frontmatter of ${filePath}`);
  }
  return value.trim();
}

function optionalString(value: unknown, field: string, filePath: string): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  if (typeof value !== "string") {
    throw new Error(`Expected "${field}" to be a string in ${filePath}`);
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseStringArray(value: unknown, field: string, filePath: string): string[] {
  if (value === undefined || value === null) {
    return [];
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`Expected "${field}" to be an array of strings in ${filePath}`);
  }
  return value.map((item) => item.trim()).filter(Boolean);
}

function estimateReadingTimeMinutes(source: string): number {
  const words = source
    .replace(/```[\s\S]*?```/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

function listSlugsByExtension(
  dir: string,
  extension: string,
  label: string,
): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  return fs
    .readdirSync(dir)
    .filter((entry) => entry.endsWith(extension))
    .map((entry) => {
      const slug = entry.slice(0, -extension.length);
      assertValidSlug(slug, label);
      return slug;
    })
    .sort();
}

function listMdxSlugs(dir: string, label: string): string[] {
  return listSlugsByExtension(dir, ".mdx", label);
}

async function compileContent(
  source: string,
  format: "md" | "mdx",
): Promise<ReactElement> {
  const evaluated = await evaluate(source, {
    ...jsxRuntime,
    format,
    development: false,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [
      rehypeSlug,
      [
        rehypePrettyCode,
        {
          theme: {
            light: "github-light",
            dark: "github-dark",
          },
          keepBackground: false,
        },
      ],
    ],
  });

  const MDXContent = evaluated.default;
  return createElement(MDXContent, { components: mdxComponents });
}

async function compileMdx(source: string): Promise<ReactElement> {
  return compileContent(source, "mdx");
}

async function compileMarkdown(source: string): Promise<ReactElement> {
  return compileContent(source, "md");
}

function readPostSource(slug: string): { meta: PostMeta; body: string } {
  assertValidSlug(slug, "post");
  const filePath = path.join(POSTS_DIR, `${slug}.mdx`);
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);

  const meta: PostMeta = {
    slug,
    title: requireString(data.title, "title", filePath),
    summary: requireString(data.summary, "summary", filePath),
    category:
      optionalString(data.category, "category", filePath) ??
      DEFAULT_POST_CATEGORY,
    publishedAt: normalizeDate(data.publishedAt, "publishedAt", filePath),
    updatedAt:
      data.updatedAt !== undefined
        ? normalizeDate(data.updatedAt, "updatedAt", filePath)
        : undefined,
    tags: parseStringArray(data.tags, "tags", filePath),
    featured: Boolean(data.featured),
    readingTimeMinutes: estimateReadingTimeMinutes(content),
  };

  return { meta, body: content };
}

function readProjectSource(slug: string): { meta: ProjectMeta; body: string } {
  assertValidSlug(slug, "project");
  const filePath = path.join(PROJECTS_DIR, `${slug}.mdx`);
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);

  const meta: ProjectMeta = {
    slug,
    title: requireString(data.title, "title", filePath),
    summary: requireString(data.summary, "summary", filePath),
    publishedAt: normalizeDate(data.publishedAt, "publishedAt", filePath),
    role: requireString(data.role, "role", filePath),
    status: requireString(data.status, "status", filePath),
    stack: parseStringArray(data.stack, "stack", filePath),
    featured: Boolean(data.featured),
    repoUrl: optionalString(data.repoUrl, "repoUrl", filePath),
    liveUrl: optionalString(data.liveUrl, "liveUrl", filePath),
  };

  return { meta, body: content };
}

export function getPostSlugs(): string[] {
  return listMdxSlugs(POSTS_DIR, "post");
}

export function getAllPosts(): PostMeta[] {
  return getPostSlugs()
    .map((slug) => readPostSource(slug).meta)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function getFeaturedPosts(limit = 3): PostMeta[] {
  const posts = getAllPosts();
  const featured = posts.filter((post) => post.featured);
  return (featured.length > 0 ? featured : posts).slice(0, limit);
}

export function getPostMetaBySlug(slug: string): PostMeta | null {
  if (!SLUG_PATTERN.test(slug)) {
    return null;
  }
  const slugs = getPostSlugs();
  if (!slugs.includes(slug)) {
    return null;
  }
  return readPostSource(slug).meta;
}

export async function getPostBySlug(slug: string): Promise<PostEntry | null> {
  if (!SLUG_PATTERN.test(slug)) {
    return null;
  }
  const slugs = getPostSlugs();
  if (!slugs.includes(slug)) {
    return null;
  }
  const { meta, body } = readPostSource(slug);
  const content = await compileMdx(body);
  return { ...meta, content };
}

export function getProjectSlugs(): string[] {
  return listMdxSlugs(PROJECTS_DIR, "project");
}

export function getAllProjects(): ProjectMeta[] {
  return getProjectSlugs()
    .map((slug) => readProjectSource(slug).meta)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function getFeaturedProjects(limit = 3): ProjectMeta[] {
  const projects = getAllProjects();
  const featured = projects.filter((project) => project.featured);
  return (featured.length > 0 ? featured : projects).slice(0, limit);
}

export function getProjectMetaBySlug(slug: string): ProjectMeta | null {
  if (!SLUG_PATTERN.test(slug)) {
    return null;
  }
  const slugs = getProjectSlugs();
  if (!slugs.includes(slug)) {
    return null;
  }
  return readProjectSource(slug).meta;
}

export async function getProjectBySlug(
  slug: string,
): Promise<ProjectEntry | null> {
  if (!SLUG_PATTERN.test(slug)) {
    return null;
  }
  const slugs = getProjectSlugs();
  if (!slugs.includes(slug)) {
    return null;
  }
  const { meta, body } = readProjectSource(slug);
  const content = await compileMdx(body);
  return { ...meta, content };
}

function readSloppieSource(slug: string): {
  meta: SloppieMeta;
  sections: SloppieSections;
} {
  assertValidSlug(slug, "sloppie");
  const filePath = path.join(SLOPPIE_DIR, `${slug}.md`);
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);

  const meta = parseSloppieFrontmatter(
    data as Record<string, unknown>,
    slug,
    filePath,
  );
  const sections = parseSloppieSections(content, filePath);

  return { meta, sections };
}

export function getSloppieSlugs(): string[] {
  return listSlugsByExtension(SLOPPIE_DIR, ".md", "sloppie");
}

export function getAllSloppieEntries(): SloppieMeta[] {
  return sortSloppieEntries(
    getSloppieSlugs().map((slug) => readSloppieSource(slug).meta),
  );
}

export function getSloppieMetaBySlug(slug: string): SloppieMeta | null {
  if (!SLUG_PATTERN.test(slug)) {
    return null;
  }
  const slugs = getSloppieSlugs();
  if (!slugs.includes(slug)) {
    return null;
  }
  return readSloppieSource(slug).meta;
}

export async function getSloppieBySlug(
  slug: string,
): Promise<SloppieEntry | null> {
  if (!SLUG_PATTERN.test(slug)) {
    return null;
  }
  const slugs = getSloppieSlugs();
  if (!slugs.includes(slug)) {
    return null;
  }
  const { meta, sections } = readSloppieSource(slug);
  const output = await compileMarkdown(sections.output);
  const note = sections.note
    ? await compileMarkdown(sections.note)
    : undefined;
  return {
    ...meta,
    prompt: sections.prompt,
    output,
    ...(note ? { note } : {}),
  };
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function formatDate(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Cannot format invalid date "${dateString}"`);
  }
  return dateFormatter.format(date);
}
