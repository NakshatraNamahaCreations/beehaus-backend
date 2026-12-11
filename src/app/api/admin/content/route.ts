import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { cleanAddons, cleanGallery, cleanSettings, cleanSuites, InvalidContent, loadContentRecord, saveSection } from "@/lib/server/content";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Block, Booking } from "@/lib/server/models";

/** GET /api/admin/content → all editable content, fresh from the database */
export const GET = handle(async () => {
  if (!(await currentAdmin())) return unauthorized();
  return Response.json(await loadContentRecord(), { headers: { "Cache-Control": "no-store" } });
});

/** PUT /api/admin/content { section: "suites" | "addons" | "gallery" | "settings", value } → saves that section */
export const PUT = handle(async (req: Request) => {
  if (!(await currentAdmin())) return unauthorized();
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("Invalid request.");

  try {
    switch (body.section) {
      case "suites": {
        const suites = cleanSuites(body.value);
        // A suite with bookings or blocks can't be deleted (they'd lose their suite); hide it instead.
        const current = await loadContentRecord();
        const removed = current.suites.filter((s) => !suites.some((n) => n.slug === s.slug)).map((s) => s.slug);
        if (removed.length) {
          await db();
          const [booked, blocked] = await Promise.all([Booking.distinct("suite", { suite: { $in: removed } }), Block.distinct("suite", { suite: { $in: removed } })]);
          const inUse = [...new Set([...booked, ...blocked])];
          if (inUse.length) {
            const names = inUse.map((slug) => current.suites.find((s) => s.slug === slug)?.name ?? slug).join(", ");
            return bad(`${names} has bookings or blocked dates, so it can't be deleted. Hide it from the website instead.`, 409);
          }
        }
        await saveSection("suites", suites);
        break;
      }
      case "addons":
        await saveSection("addons", cleanAddons(body.value));
        break;
      case "gallery":
        await saveSection("gallery", cleanGallery(body.value));
        break;
      case "settings":
        await saveSection("settings", cleanSettings(body.value));
        break;
      default:
        return bad("Unknown section.");
    }
  } catch (err) {
    if (err instanceof InvalidContent) return bad(err.message);
    throw err;
  }
  return Response.json({ ok: true, content: await loadContentRecord() });
});
