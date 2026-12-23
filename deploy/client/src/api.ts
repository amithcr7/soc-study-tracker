// Fetch-based RPC client with the same interface the Muse Space version
// used: api.<action>(args) -> Promise<response>. It POSTs { action, args }
// to /api/actions on the same origin. Server errors arrive as
// { error: "friendly message" } and are thrown as Error(message), which is
// exactly what auth.tsx / App.tsx already display to the user.
//
// `import type { Actions }` is type-only: no server code enters the bundle.

import type { Actions } from "../../server/src/actions";
import type { z } from "zod";

type ActionMap = typeof Actions;
export type ApiRequest<A extends keyof ActionMap> = z.infer<ActionMap[A]["request"]>;
export type ApiResponse<_Api, A extends keyof ActionMap> = Awaited<
  ReturnType<ActionMap[A]["handler"]>
>;

async function call(action: string, args: unknown): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch("/api/actions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, args }),
    });
  } catch {
    throw new Error("Cannot reach the server. Check your internet and try again.");
  }
  const body = (await res.json().catch(() => null)) as
    | { error?: string }
    | Record<string, unknown>
    | null;
  if (!res.ok) {
    const message =
      body && typeof body === "object" && "error" in body && typeof body.error === "string"
        ? body.error
        : "Something went wrong. Try again.";
    throw new Error(message);
  }
  return body;
}

export const api = new Proxy({} as { [K in keyof ActionMap]: (args: ApiRequest<K>) => Promise<Awaited<ReturnType<ActionMap[K]["handler"]>>> }, {
  get(_target, prop) {
    if (typeof prop !== "string") return undefined;
    return (args: unknown) => call(prop, args);
  },
});
