import { search } from "../../importer";
import { parseRepo } from "../../game";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  try {
    const r = await search(
      parseRepo(q.get("repo") || ""),
      Number(q.get("page")),
      q.get("until") || "",
      q.get("kind") || "fix",
    );
    return Response.json(r, { headers: { "Cache-Control": "public, max-age=300" } });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "GitHub is unavailable." },
      { status: 400 },
    );
  }
}
