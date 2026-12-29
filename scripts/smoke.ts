import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

interface SmokeCheck {
  path: string;
  expectedStatus: number;
  contentTypeIncludes: string;
  bodyIncludes?: readonly string[];
  bodyLowerIncludes?: readonly string[];
  bodyExcludes?: readonly string[];
}

const MAX_LOG_LINES = 200;
const READINESS_TIMEOUT_MS = 15_000;
const READINESS_POLL_MS = 200;
const REQUEST_TIMEOUT_MS = 5_000;
const SHUTDOWN_TIMEOUT_MS = 5_000;

const CHECKS: readonly SmokeCheck[] = [
  {
    path: "/",
    expectedStatus: 200,
    contentTypeIncludes: "text/html",
    bodyIncludes: [
      "Jaebeen Lee",
      "Featured Projects",
      "Latest Writing",
      'href="/projects"',
      'href="/blog"',
      'href="/blog/cheap-dual-agent-dev-setup"',
      'href="/sloppie"',
      'href="/rss.xml"',
    ],
  },
  {
    path: "/projects",
    expectedStatus: 200,
    contentTypeIncludes: "text/html",
    bodyIncludes: ["Projects"],
  },
  {
    path: "/blog",
    expectedStatus: 200,
    contentTypeIncludes: "text/html",
    bodyIncludes: [
      "Blog",
      "Agentic Workflows",
      "My Cheap, Dual-Agent Development Setup",
      'href="/blog/cheap-dual-agent-dev-setup"',
      'href="/sloppie"',
    ],
  },
  {
    path: "/blog/cheap-dual-agent-dev-setup",
    expectedStatus: 200,
    contentTypeIncludes: "text/html",
    bodyIncludes: [
      "My Cheap, Dual-Agent Development Setup",
      "Agentic Workflows",
      "https://github.com/ejaebeen/jl-agent-kit",
      "https://github.com/croffasia/itsaplan",
      "https://github.com/herdrdev/herdr-app",
    ],
  },
  {
    path: "/sloppie",
    expectedStatus: 200,
    contentTypeIncludes: "text/html",
    bodyIncludes: [
      "Sloppie",
      "noindex, follow",
      "Graphiti vs flat pgvector for research notes",
    ],
  },
  {
    path: "/sloppie/graphiti-vs-flat-pgvector",
    expectedStatus: 200,
    contentTypeIncludes: "text/html",
    bodyIncludes: [
      "Graphiti vs flat pgvector for research notes",
      "noindex, follow",
      "Raw AI Output",
      "Margin Note",
    ],
  },
  {
    path: "/sitemap.xml",
    expectedStatus: 200,
    contentTypeIncludes: "xml",
    bodyIncludes: [
      "<urlset",
      "<loc>https://jaebeenlee.com</loc>",
      "<loc>https://jaebeenlee.com/projects</loc>",
      "<loc>https://jaebeenlee.com/blog</loc>",
      "<loc>https://jaebeenlee.com/blog/cheap-dual-agent-dev-setup</loc>",
    ],
    bodyExcludes: ["/sloppie"],
  },
  {
    path: "/robots.txt",
    expectedStatus: 200,
    contentTypeIncludes: "text/plain",
    bodyLowerIncludes: ["user-agent: *"],
    bodyIncludes: ["Sitemap: https://jaebeenlee.com/sitemap.xml"],
  },
  {
    path: "/rss.xml",
    expectedStatus: 200,
    contentTypeIncludes: "application/rss+xml",
    bodyIncludes: [
      "<?xml",
      '<rss version="2.0"',
      "<channel>",
      "<title>Jaebeen Lee</title>",
      "<item>",
      "My Cheap, Dual-Agent Development Setup",
      "https://jaebeenlee.com/blog/cheap-dual-agent-dev-setup",
    ],
    bodyExcludes: ["/sloppie", "Graphiti vs flat pgvector"],
  },
  {
    path: "/blog/nonexistent-post",
    expectedStatus: 404,
    contentTypeIncludes: "text/html",
    bodyIncludes: ["Page not found"],
  },
  {
    path: "/projects/nonexistent-project",
    expectedStatus: 404,
    contentTypeIncludes: "text/html",
    bodyIncludes: ["Page not found"],
  },
  {
    path: "/sloppie/nonexistent-entry",
    expectedStatus: 404,
    contentTypeIncludes: "text/html",
    bodyIncludes: ["Page not found"],
  },
];

function parsePort(rawPort: string): number {
  if (!/^\d+$/.test(rawPort)) {
    throw new Error(
      `Invalid SMOKE_PORT "${rawPort}". Expected an integer between 1 and 65535.`,
    );
  }
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      `Invalid SMOKE_PORT "${rawPort}". Expected an integer between 1 and 65535.`,
    );
  }
  return port;
}

async function assertPortAvailable(port: number): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.once("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") {
        reject(
          new Error(
            `Port ${port} on 127.0.0.1 is already in use; refusing to reuse an existing server. Stop the existing process or set SMOKE_PORT to a free port.`,
          ),
        );
        return;
      }
      reject(error);
    });
    server.listen(port, "127.0.0.1", () => {
      server.close((closeError) => {
        if (closeError) {
          reject(closeError);
          return;
        }
        resolve();
      });
    });
  });
}

function createLogBuffer(maxLines: number): {
  append: (stream: "stdout" | "stderr", chunk: Buffer | string) => void;
  dump: () => string;
} {
  const lines: string[] = [];
  const remainders: Record<"stdout" | "stderr", string> = {
    stdout: "",
    stderr: "",
  };

  function pushLine(stream: "stdout" | "stderr", line: string): void {
    lines.push(`[${stream}] ${line}`);
    if (lines.length > maxLines) {
      lines.shift();
    }
  }

  return {
    append(stream, chunk) {
      const combined = remainders[stream] + chunk.toString();
      const parts = combined.split(/\r?\n/);
      remainders[stream] = parts.pop() ?? "";
      for (const line of parts) {
        if (line.length > 0) {
          pushLine(stream, line);
        }
      }
    },
    dump() {
      const allLines = [...lines];
      for (const stream of ["stdout", "stderr"] as const) {
        const tail = remainders[stream];
        if (tail.length > 0) {
          allLines.push(`[${stream}] ${tail}`);
        }
      }
      return allLines.join("\n");
    },
  };
}

function isProcessRunning(child: ChildProcess): boolean {
  return (
    child.pid !== undefined &&
    child.exitCode === null &&
    child.signalCode === null
  );
}

async function stopServer(
  child: ChildProcess,
  closePromise: Promise<void>,
): Promise<void> {
  if (!isProcessRunning(child)) {
    if (child.pid !== undefined) {
      await closePromise;
    }
    return;
  }

  child.kill("SIGTERM");

  let forceKillTimer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<void>((resolve) => {
    forceKillTimer = setTimeout(() => {
      if (isProcessRunning(child)) {
        child.kill("SIGKILL");
      }
      resolve();
    }, SHUTDOWN_TIMEOUT_MS);
    forceKillTimer.unref();
  });

  await Promise.race([closePromise, timeoutPromise]);
  if (forceKillTimer !== undefined) {
    clearTimeout(forceKillTimer);
  }
  await closePromise;
}

async function waitForReadiness(
  baseUrl: string,
  getExitError: () => Error | null,
  signal: AbortSignal,
): Promise<void> {
  const deadline = Date.now() + READINESS_TIMEOUT_MS;
  const healthUrl = `${baseUrl}/robots.txt`;

  while (Date.now() < deadline) {
    if (signal.aborted) {
      throw signal.reason instanceof Error
        ? signal.reason
        : new Error("Smoke test interrupted while waiting for server readiness.");
    }

    const exitError = getExitError();
    if (exitError !== null) {
      throw exitError;
    }

    try {
      const response = await fetch(healthUrl, {
        signal: AbortSignal.any([
          signal,
          AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        ]),
      });
      if (response.ok) {
        await response.text();
        const postReadyExitError = getExitError();
        if (postReadyExitError !== null) {
          throw postReadyExitError;
        }
        return;
      }
      await response.body?.cancel();
    } catch (error: unknown) {
      if (signal.aborted) {
        throw error;
      }
      // Server may still be starting up; retry until deadline.
    }

    await delay(READINESS_POLL_MS, undefined, { signal });
  }

  const exitError = getExitError();
  if (exitError !== null) {
    throw exitError;
  }

  throw new Error(
    `Timed out waiting for production server at ${healthUrl} after ${READINESS_TIMEOUT_MS}ms.`,
  );
}

async function runChecks(
  baseUrl: string,
  signal: AbortSignal,
): Promise<void> {
  for (const check of CHECKS) {
    const url = `${baseUrl}${check.path}`;
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.any([
        signal,
        AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      ]),
    });

    assert.equal(
      response.status,
      check.expectedStatus,
      `${check.path}: expected HTTP ${check.expectedStatus}, got ${response.status}`,
    );

    const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
    assert.ok(
      contentType.includes(check.contentTypeIncludes.toLowerCase()),
      `${check.path}: expected content-type containing "${check.contentTypeIncludes}", got "${contentType}"`,
    );

    const body = await response.text();

    for (const needle of check.bodyIncludes ?? []) {
      assert.ok(
        body.includes(needle),
        `${check.path}: expected response body to include "${needle}"`,
      );
    }

    const bodyLower = body.toLowerCase();
    for (const needle of check.bodyLowerIncludes ?? []) {
      assert.ok(
        bodyLower.includes(needle.toLowerCase()),
        `${check.path}: expected response body (case-insensitive) to include "${needle}"`,
      );
    }

    for (const forbidden of check.bodyExcludes ?? []) {
      assert.ok(
        !body.includes(forbidden),
        `${check.path}: expected response body NOT to include "${forbidden}"`,
      );
    }

    console.log(`PASS ${check.path} (${response.status})`);
  }
}

async function main(): Promise<void> {
  const cwd = process.cwd();
  const buildIdPath = path.join(cwd, ".next", "BUILD_ID");
  if (!existsSync(buildIdPath)) {
    console.error(
      'Missing .next/BUILD_ID. Run "npm run build" before running "npm run test:smoke".',
    );
    process.exitCode = 1;
    return;
  }

  let port: number;
  try {
    port = parsePort(process.env.SMOKE_PORT ?? "3101");
    await assertPortAvailable(port);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    process.exitCode = 1;
    return;
  }

  const nextBin = path.join(cwd, "node_modules", "next", "dist", "bin", "next");
  if (!existsSync(nextBin)) {
    console.error(
      'Missing node_modules/next/dist/bin/next. Run "npm ci" before running "npm run test:smoke".',
    );
    process.exitCode = 1;
    return;
  }

  const baseUrl = `http://127.0.0.1:${port}`;
  const logs = createLogBuffer(MAX_LOG_LINES);
  const abortController = new AbortController();
  let childExitError: Error | null = null;
  let interruptedSignal: NodeJS.Signals | null = null;

  const child = spawn(
    process.execPath,
    [nextBin, "start", "--hostname", "127.0.0.1", "--port", String(port)],
    {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        NODE_ENV: "production",
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  );

  const closePromise = new Promise<void>((resolve) => {
    child.once("close", () => resolve());
    child.once("error", () => resolve());
  });

  child.stdout?.on("data", (chunk: Buffer) => logs.append("stdout", chunk));
  child.stderr?.on("data", (chunk: Buffer) => logs.append("stderr", chunk));

  child.once("error", (error: Error) => {
    childExitError = new Error(`Failed to spawn next start: ${error.message}`);
  });

  child.once("exit", (code, signal) => {
    if (childExitError === null) {
      const reason = signal !== null ? `signal ${signal}` : `exit code ${code}`;
      childExitError = new Error(`next start exited prematurely (${reason}).`);
    }
  });

  const onSignal = (signal: NodeJS.Signals): void => {
    interruptedSignal = signal;
    abortController.abort(new Error(`Smoke test interrupted by ${signal}.`));
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);

  let failed = false;
  try {
    await waitForReadiness(
      baseUrl,
      () => childExitError,
      abortController.signal,
    );
    await runChecks(baseUrl, abortController.signal);
    if (childExitError !== null) {
      throw childExitError;
    }
    console.log(
      `Smoke test passed (${CHECKS.length}/${CHECKS.length} checks) against ${baseUrl}.`,
    );
  } catch (error: unknown) {
    failed = true;
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Smoke test failed: ${message}`);
    process.exitCode =
      interruptedSignal === "SIGINT"
        ? 130
        : interruptedSignal === "SIGTERM"
          ? 143
          : 1;
  } finally {
    process.off("SIGINT", onSignal);
    process.off("SIGTERM", onSignal);
    await stopServer(child, closePromise);
    if (failed) {
      const captured = logs.dump();
      if (captured.length > 0) {
        console.error("\n--- next start logs ---");
        console.error(captured);
        console.error("--- end next start logs ---");
      }
    }
  }
}

void main();
