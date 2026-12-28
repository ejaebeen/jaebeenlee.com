export const SLOPPIE_STATUSES = [
  "kept",
  "salvaged",
  "discarded",
  "refuted",
] as const;

export type SloppieStatus = (typeof SLOPPIE_STATUSES)[number];
export type SloppieStatusFilter = "all" | SloppieStatus;

export interface SloppieMeta {
  slug: string;
  title: string;
  date: string;
  model: string;
  status: SloppieStatus;
  verdict: string;
  tags: string[];
  setup?: Record<string, string>;
}

export interface SloppieSections {
  prompt: string;
  output: string;
  note?: string;
}

export interface SloppieFilter {
  status?: SloppieStatusFilter;
  model?: string;
}

const SLOPPIE_STATUS_SET: ReadonlySet<string> = new Set(SLOPPIE_STATUSES);
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidIsoCalendarDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day
  );
}

function requireNonEmptyString(
  value: unknown,
  field: string,
  filePath: string,
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(
      `Missing or invalid "${field}" in sloppie frontmatter of ${filePath}`,
    );
  }
  return value.trim();
}

function parseIsoDate(value: unknown, field: string, filePath: string): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new Error(
        `Invalid Date in "${field}" of sloppie frontmatter in ${filePath}`,
      );
    }
    const iso = value.toISOString().slice(0, 10);
    if (!isValidIsoCalendarDate(iso)) {
      throw new Error(
        `Invalid calendar date "${iso}" in "${field}" of ${filePath}`,
      );
    }
    return iso;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!isValidIsoCalendarDate(trimmed)) {
      throw new Error(
        `Invalid "${field}" value "${trimmed}" in ${filePath}. Expected ISO YYYY-MM-DD.`,
      );
    }
    return trimmed;
  }

  throw new Error(
    `Missing or invalid "${field}" in sloppie frontmatter of ${filePath}. Expected ISO YYYY-MM-DD.`,
  );
}

function parseStatus(value: unknown, filePath: string): SloppieStatus {
  if (typeof value !== "string") {
    throw new Error(
      `Missing or invalid "status" in sloppie frontmatter of ${filePath}. Expected one of: ${SLOPPIE_STATUSES.join(", ")}.`,
    );
  }
  const normalized = value.trim();
  if (!SLOPPIE_STATUS_SET.has(normalized)) {
    throw new Error(
      `Invalid "status" value "${normalized}" in ${filePath}. Expected one of: ${SLOPPIE_STATUSES.join(", ")}.`,
    );
  }
  return normalized as SloppieStatus;
}

function parseTags(value: unknown, filePath: string): string[] {
  if (value === undefined || value === null) {
    return [];
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(
      `Expected "tags" to be an array of strings in sloppie frontmatter of ${filePath}`,
    );
  }
  return value.map((item) => item.trim()).filter(Boolean);
}

function parseSetup(
  value: unknown,
  filePath: string,
): Record<string, string> | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new Error(
      `Expected "setup" to be a key-value map in sloppie frontmatter of ${filePath}`,
    );
  }

  const result: Record<string, string> = {};
  for (const [rawKey, rawVal] of Object.entries(
    value as Record<string, unknown>,
  )) {
    const key = rawKey.trim();
    if (key.length === 0) {
      throw new Error(
        `Empty key in "setup" frontmatter of ${filePath}`,
      );
    }
    if (
      typeof rawVal === "string" ||
      typeof rawVal === "number" ||
      typeof rawVal === "boolean"
    ) {
      const normalized = String(rawVal).trim();
      if (normalized.length === 0) {
        throw new Error(
          `Empty value for "setup.${key}" in sloppie frontmatter of ${filePath}`,
        );
      }
      result[key] = normalized;
    } else {
      throw new Error(
        `Expected scalar string/number/boolean for "setup.${key}" in ${filePath}`,
      );
    }
  }

  return Object.keys(result).length > 0 ? result : undefined;
}

export function parseSloppieFrontmatter(
  data: Record<string, unknown>,
  slug: string,
  filePath: string,
): SloppieMeta {
  const setup = parseSetup(data.setup, filePath);
  return {
    slug,
    title: requireNonEmptyString(data.title, "title", filePath),
    date: parseIsoDate(data.date, "date", filePath),
    model: requireNonEmptyString(data.model, "model", filePath),
    status: parseStatus(data.status, filePath),
    verdict: requireNonEmptyString(data.verdict, "verdict", filePath),
    tags: parseTags(data.tags, filePath),
    ...(setup ? { setup } : {}),
  };
}

type SectionKey = "prompt" | "output" | "note";

const SECTION_HEADING_MAP: Record<string, SectionKey> = {
  prompt: "prompt",
  output: "output",
  note: "note",
};

const FENCE_OPEN_PATTERN = /^[ \t]{0,3}(`{3,}|~{3,})/;
const H2_HEADING_PATTERN = /^##[ \t]+(.+?)[ \t]*#*$/;

export function parseSloppieSections(
  body: string,
  filePath: string,
): SloppieSections {
  const lines = body.split(/\r?\n/);
  const buckets: Partial<Record<SectionKey, string[]>> = {};

  let activeSection: SectionKey | null = null;
  let fenceChar: "`" | "~" | null = null;
  let fenceLength = 0;

  for (const line of lines) {
    if (fenceChar !== null) {
      const closePattern = new RegExp(
        `^[ \\t]{0,3}${fenceChar}{${fenceLength},}[ \\t]*$`,
      );
      if (closePattern.test(line)) {
        fenceChar = null;
        fenceLength = 0;
      }
      if (activeSection !== null) {
        buckets[activeSection]!.push(line);
      }
      continue;
    }

    const fenceOpen = FENCE_OPEN_PATTERN.exec(line);
    const fenceMarker = fenceOpen?.[1];
    const isBacktickInlineSpan =
      fenceOpen !== null &&
      fenceMarker !== undefined &&
      fenceMarker[0] === "`" &&
      line.slice(fenceOpen[0].length).includes("`");
    if (fenceOpen && fenceMarker && !isBacktickInlineSpan) {
      fenceChar = fenceMarker[0] as "`" | "~";
      fenceLength = fenceMarker.length;
      if (activeSection !== null) {
        buckets[activeSection]!.push(line);
      } else if (line.trim().length > 0) {
        throw new Error(
          `Unexpected content before first section heading ("## Prompt" or "## Output") in ${filePath}`,
        );
      }
      continue;
    }

    const headingMatch = H2_HEADING_PATTERN.exec(line);
    if (headingMatch) {
      const headingKey = SECTION_HEADING_MAP[headingMatch[1]!.trim().toLowerCase()];
      if (headingKey) {
        if (buckets[headingKey] !== undefined) {
          throw new Error(
            `Duplicate "## ${headingMatch[1]!.trim()}" section in ${filePath}`,
          );
        }
        buckets[headingKey] = [];
        activeSection = headingKey;
        continue;
      }
    }

    if (activeSection === null) {
      if (line.trim().length > 0) {
        throw new Error(
          `Unexpected content before first section heading ("## Prompt" or "## Output") in ${filePath}`,
        );
      }
      continue;
    }

    buckets[activeSection]!.push(line);
  }

  const prompt = buckets.prompt?.join("\n").trim() ?? "";
  const output = buckets.output?.join("\n").trim() ?? "";
  const rawNote = buckets.note?.join("\n").trim();

  if (prompt.length === 0) {
    throw new Error(
      `Missing or empty "## Prompt" section in sloppie entry ${filePath}`,
    );
  }
  if (output.length === 0) {
    throw new Error(
      `Missing or empty "## Output" section in sloppie entry ${filePath}`,
    );
  }

  return {
    prompt,
    output,
    ...(rawNote && rawNote.length > 0 ? { note: rawNote } : {}),
  };
}

export function sortSloppieEntries<T extends Pick<SloppieMeta, "date" | "slug">>(
  entries: readonly T[],
): T[] {
  return [...entries].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) {
      return byDate;
    }
    return a.slug.localeCompare(b.slug);
  });
}

export function getDistinctSloppieModels(
  entries: readonly Pick<SloppieMeta, "model">[],
): string[] {
  const unique = new Set<string>();
  for (const entry of entries) {
    unique.add(entry.model);
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b));
}

export function filterSloppieEntries<
  T extends Pick<SloppieMeta, "status" | "model">,
>(entries: readonly T[], filter: SloppieFilter): T[] {
  const status = filter.status ?? "all";
  const model = filter.model ?? "all";

  return entries.filter((entry) => {
    if (status !== "all" && entry.status !== status) {
      return false;
    }
    if (model !== "all" && entry.model !== model) {
      return false;
    }
    return true;
  });
}
