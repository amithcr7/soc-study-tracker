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

/* Security headers on every response. CSP allows the in-page
   youtube-nocookie embeds, YouTube thumbnails and Google Fonts the
   client actually uses; everything else is same-origin. */
const SECURITY_HEADERS: Record<string, string> = {
  "content-security-policy": [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https://img.youtube.com https://i.ytimg.com",
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; "),
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...SECURITY_HEADERS },
  });
}

const MAX_BODY_BYTES = 256 * 1024;

async function handleAction(db: Db, req: Request): Promise<Response> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ error: "Request too large." }, 413);
  let payload: { action?: unknown; args?: unknown };
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return json({ error: "Request too large." }, 413);
    payload = JSON.parse(text) as { action?: unknown; args?: unknown };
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

    if (path === "/robots.txt") {
      return new Response("User-agent: *\nAllow: /\n", {
        headers: { "content-type": "text/plain; charset=utf-8", ...SECURITY_HEADERS },
      });
    }
    // Static client. Block path traversal. SPA fallback ONLY for
    // extensionless routes: a missing /assets/*.js or *.png is a real 404,
    // not index.html with a 200 (which breaks browsers and hides bad links).
    const rel = normalize(path).replace(/^(\.\.[/\\])+/, "").replace(/^\/+/, "");
    const filePath = join(clientDistDir, rel === "" ? "index.html" : rel);
    const looksLikeFile = /\.[a-zA-Z0-9]{1,10}$/.test(path) || path.startsWith("/assets/");
    if (looksLikeFile && !(existsSync(filePath) && !filePath.endsWith("/"))) {
      return new Response("Not found.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", ...SECURITY_HEADERS } });
    }
    const target = existsSync(filePath) && !filePath.endsWith("/") ? filePath : join(clientDistDir, "index.html");
    const file = Bun.file(target);
    if (!(await file.exists())) {
      return new Response("Client not built. Run: bun run build", { status: 503, headers: SECURITY_HEADERS });
    }
    const ext = target.slice(target.lastIndexOf("."));
    const isIndex = target.endsWith("index.html");
    return new Response(req.method === "HEAD" ? null : file, {
      headers: {
        "content-type": MIME[ext] ?? "application/octet-stream",
        // Hashed assets can cache forever; index.html must revalidate so
        // new deploys show up immediately.
        "cache-control": isIndex ? "no-cache" : "public, max-age=31536000, immutable",
        ...SECURITY_HEADERS,
      },
    });
  };
}
