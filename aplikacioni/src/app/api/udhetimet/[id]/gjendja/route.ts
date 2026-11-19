import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSql } from "@/lib/db";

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
        SELECT k.id, k.udhetimi_id, k.udhetari_id, k.status,
               p.emri AS udhetari_emri
        FROM kerkesa_vendesh k
        JOIN profilet p ON p.github_id = k.udhetari_id
        WHERE k.udhetimi_id = ${id}
        ORDER BY k.krijuar_ne DESC
        LIMIT 1
      `;
      request = rows[0] ?? null;
    } else {
      const rows = await sql`
        SELECT k.id, k.udhetimi_id, k.udhetari_id, k.status,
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
  const { id } = await context.params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Hyr në llogari." }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as { veprim?: string } | null;
  const veprim = body?.veprim;
  if (veprim !== "kerkese" && veprim !== "prano") {
    return Response.json({ error: "Veprimi i pavlefshëm." }, { status: 400 });
  }

  const sql = getSql();
  const userId = session.user.id;

  try {
    await sql`
      INSERT INTO profilet (github_id, emri)
      VALUES (${userId}, ${session.user.name ?? "Student"})
      ON CONFLICT (github_id) DO NOTHING
    `;

    if (veprim === "kerkese") {
      const tripRows = await sql`
        SELECT vende, shofer_id FROM udhetimet WHERE id = ${id}
      `;
      if (tripRows.length !== 1) {
        return Response.json({ error: "Udhëtimi nuk u gjet." }, { status: 404 });
      }
      if (Number(tripRows[0].vende) <= 0) {
        return Response.json({ error: "Nuk ka vende të lira." }, { status: 409 });
      }
      if (String(tripRows[0].shofer_id ?? "") === userId) {
        return Response.json({ error: "Shoferi nuk dërgon kërkesë për udhëtimin e vet." }, { status: 403 });
      }

      await sql`
        INSERT INTO kerkesa_vendesh (udhetimi_id, udhetari_id, status)
        VALUES (${id}, ${userId}, 'nepritje')
        ON CONFLICT (udhetimi_id, udhetari_id)
        DO UPDATE SET status = 'nepritje', perditesuar_ne = NOW()
        WHERE kerkesa_vendesh.status = 'nepritje'
      `;
      return Response.json({ ruajtur: true, status: "nepritje" });
    }

    const requestRows = await sql`
      WITH requesti AS (
        UPDATE kerkesa_vendesh k
        SET status = 'pranuar', perditesuar_ne = NOW()
        WHERE k.udhetimi_id = ${id}
          AND k.status = 'nepritje'
          AND EXISTS (
            SELECT 1 FROM udhetimet u
            WHERE u.id = k.udhetimi_id
              AND u.shofer_id = ${userId}
              AND u.vende > 0
          )
        RETURNING k.id
      ),
      udhetimi AS (
        UPDATE udhetimet u
        SET vende = vende - 1
        WHERE u.id = ${id}
          AND u.shofer_id = ${userId}
          AND u.vende > 0
          AND EXISTS (SELECT 1 FROM requesti)
        RETURNING u.id
      )
      SELECT
        (SELECT id FROM requesti) AS request_id,
        (SELECT id FROM udhetimi) AS udhetimi_id
    `;

    if (!requestRows[0]?.request_id || !requestRows[0]?.udhetimi_id) {
      return Response.json({ error: "Nuk ka kërkesë për të pranuar ose nuk ka vende të lira." }, { status: 409 });
    }

    return Response.json({ ruajtur: true, status: "pranuar" });
  } catch {
    return Response.json({ error: "Veprimi nuk u ruajt në server." }, { status: 503 });
  }
}
