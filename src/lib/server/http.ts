import { unstable_rethrow } from "next/navigation";

/** Wrap a route handler so unexpected errors return a clean JSON 500 (and are logged on the server). */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      unstable_rethrow(err); // let Next.js's own internal signals (e.g. during build) pass through
      console.error("[api]", err);
      const message = err instanceof Error && err.message.startsWith("MONGODB_URI") ? err.message : "Something went wrong. Please try again.";
      return Response.json({ error: message }, { status: 500 });
    }
  };
}

export const bad = (error: string, status = 400) => Response.json({ error }, { status });
