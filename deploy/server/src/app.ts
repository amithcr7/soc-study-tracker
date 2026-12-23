import { existsSync } from "node:fs";
import { join, normalize } from "node:path";
import { ZodError } from "zod";
import { Actions, type ActionName } from "./actions";
import type { Db } from "./db";

/* One fetch handler for everything:
   - GET  /healthz        -> { ok: true }            (Render health check)
   - POST /api/actions    -> { action, args } RPC, same shape the original
                             Muse Space client used; JSON in, JSON out.
                             Errors: { error: "friendly message" }.
   - everything else      -> built React client from client/dist,
                             with SPA fallback to index.html. */

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".map": "application/json",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

async function handleAction(db: Db, req: Request): Promise<Response> {
  let payload: { action?: unknown; args?: unknown };
  try {
    payload = (await req.json()) as { action?: unknown; args?: unknown };
  } catch {
    return json({ error: "Bad request. Try again." }, 400);
  }
  const name = payload.action;
  if (typeof name !== "string" || !(name in Actions)) {
    return json({ error: "Unknown action." }, 400);
  }
  const action = Actions[name as ActionName];
  try {
    const args = action.request.parse(payload.args ?? {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await (action.handler as (db: Db, args: any) => Promise<unknown>)(db, args);
    return json(result);
  } catch (err) {
    if (err instanceof ZodError) {
      const first = err.issues[0];
      return json({ error: first?.message ?? "Check the form and try again." }, 400);
    }
    if (err instanceof Error) {
      // Handler errors are written for users (simple English) by design.
      return json({ error: err.message }, 400);
    }
    console.error("action failed", name, err);
    return json({ error: "Something went wrong. Try again." }, 500);
  }
}

export function createApp(db: Db, clientDistDir: string) {
  return async function fetchHandler(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const path = decodeURIComponent(url.pathname);

    if (path === "/healthz") return json({ ok: true });
    if (path === "/api/actions") {
      if (req.method !== "POST") return json({ error: "Use POST." }, 405);
      return handleAction(db, req);
    }
    if (path.startsWith("/api/")) return json({ error: "Not found." }, 404);
    if (req.method !== "GET" && req.method !== "HEAD") {
      return json({ error: "Not found." }, 404);
    }

    // Static client with SPA fallback. Block path traversal.
    const rel = normalize(path).replace(/^(\.\.[/\\])+/, "").replace(/^\/+/, "");
    const filePath = join(clientDistDir, rel === "" ? "index.html" : rel);
    const target = existsSync(filePath) && !filePath.endsWith("/") ? filePath : join(clientDistDir, "index.html");
    const file = Bun.file(target);
    if (!(await file.exists())) {
      return new Response("Client not built. Run: bun run build", { status: 503 });
    }
    const ext = target.slice(target.lastIndexOf("."));
    const isIndex = target.endsWith("index.html");
    return new Response(req.method === "HEAD" ? null : file, {
      headers: {
        "content-type": MIME[ext] ?? "application/octet-stream",
        // Hashed assets can cache forever; index.html must revalidate so
        // new deploys show up immediately.
        "cache-control": isIndex ? "no-cache" : "public, max-age=31536000, immutable",
      },
    });
  };
}
