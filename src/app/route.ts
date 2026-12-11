/** GET / → a quick check that the API is up (open https://api.bhaus.in in a browser). */
export function GET() {
  return Response.json({ ok: true, name: "Bee Haus API", time: new Date().toISOString() });
}
