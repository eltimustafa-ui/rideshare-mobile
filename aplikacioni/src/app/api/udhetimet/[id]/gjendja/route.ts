import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { postGjendja } from "@/lib/gjendja-post";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Hyr në llogari." }, { status: 401 });
  }

  const sql = getSql();
  const userId = session.user.id;

  try {
    const tripRows = await sql`
      SELECT id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id
      FROM udhetimet WHERE id = ${id}
    `;
    if (tripRows.length !== 1) {
      return Response.json({ error: "Udhëtimi nuk u gjet." }, { status: 404 });
    }

    await sql`
      INSERT INTO profilet (github_id, emri)
      VALUES (${userId}, ${session.user.name ?? "Student"})
      ON CONFLICT (github_id) DO NOTHING
    `;

    const trip = tripRows[0];
    const owner = String(trip.shofer_id ?? "") === userId;

    let request = null;
    if (owner) {
      const rows = await sql`
        SELECT k.id::text AS id, k.udhetimi_id, k.udhetari_id, k.status,
               p.emri AS udhetari_emri
        FROM kerkesa_vendesh k
        JOIN profilet p ON p.github_id = k.udhetari_id
        WHERE k.udhetimi_id = ${id}
        ORDER BY (k.status = 'nepritje') DESC, k.krijuar_ne DESC
        LIMIT 1
      `;
      request = rows[0] ?? null;
    } else {
      const rows = await sql`
        SELECT k.id::text AS id, k.udhetimi_id, k.udhetari_id, k.status,
               p.emri AS udhetari_emri
        FROM kerkesa_vendesh k
        JOIN profilet p ON p.github_id = k.udhetari_id
        WHERE k.udhetimi_id = ${id} AND k.udhetari_id = ${userId}
      `;
      request = rows[0] ?? null;
    }

    return Response.json({
      trip: {
        id: trip.id,
        nisja: trip.nisja,
        destinacioni: trip.destinacioni,
        ora: trip.ora,
        vendtakimi: trip.vendtakimi,
        vende: Number(trip.vende),
      },
      owner,
      request,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Gjendja nuk mund të lexohet tani." }, { status: 503 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return postGjendja(request, context, {
    getSession: () => getServerSession(authOptions),
    getSql,
  });
}
