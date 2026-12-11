import { getContent } from "@/lib/server/content";
import { handle } from "@/lib/server/http";

/**
 * GET /api/content → everything the website shows (suites, add-ons, gallery, contact details,
 * policies). Hidden suites and add-ons are left out. Always fresh: the website caches it itself.
 */
export const GET = handle(async () => {
  return Response.json(await getContent(), { headers: { "Cache-Control": "no-store" } });
});
