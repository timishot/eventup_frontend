import { me } from "@/lib/me";
import { getRoom, roomRev } from "@/lib/store";

/** Asked every few seconds by everyone in a room, so it answers with nothing at all when nothing has changed. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const headers = { "Cache-Control": "private, no-store" };
  const seen = Number(new URL(req.url).searchParams.get("v"));
  if (seen && seen === (await roomRev(id))) return new Response(null, { status: 204, headers });
  const room = await getRoom(id, (await me())?.id);
  return room ? Response.json(room, { headers }) : Response.json({ error: "No such event." }, { status: 404, headers });
}
