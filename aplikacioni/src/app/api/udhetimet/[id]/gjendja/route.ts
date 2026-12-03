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
  const { id } = await context.params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Hyr në llogari." }, { status: 401 });
  }

  let body: { veprim?: string; kerkesaId?: string } | null;
  try {
    body = await request.json() as { veprim?: string; kerkesaId?: string };
  } catch {
    body = null;
  }
  const veprim = body?.veprim;
  if (veprim !== "kerkese" && veprim !== "prano") {
    return Response.json({ error: "Veprimi i pavlefshëm." }, { status: 400 });
  }
  const kerkesaId = body?.kerkesaId;
  if (veprim === "prano" && (
    typeof kerkesaId !== "string"
    || !/^[1-9]\d*$/.test(kerkesaId)
    || kerkesaId.length > 19
    || (kerkesaId.length === 19 && kerkesaId > "9223372036854775807")
  )) {
    return Response.json({ error: "Zgjidh kërkesën që dëshiron të pranosh." }, { status: 400 });
  }

  const sql = getSql();
  const userId = session.user.id;

  try {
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
        INSERT INTO profilet (github_id, emri)
        VALUES (${userId}, ${session.user.name ?? "Student"})
        ON CONFLICT (github_id) DO NOTHING
      `;

      await sql`
        INSERT INTO kerkesa_vendesh (udhetimi_id, udhetari_id, status)
        VALUES (${id}, ${userId}, 'nepritje')
        ON CONFLICT (udhetimi_id, udhetari_id)
        DO UPDATE SET status = 'nepritje', perditesuar_ne = NOW()
        WHERE kerkesa_vendesh.status = 'nepritje'
      `;
      return Response.json({ ruajtur: true, status: "nepritje" });
    }

    const tripRows = await sql`
      SELECT shofer_id FROM udhetimet WHERE id = ${id}
    `;
    if (tripRows.length !== 1) {
      return Response.json({ error: "Udhëtimi nuk u gjet." }, { status: 404 });
    }
    if (String(tripRows[0].shofer_id ?? "") !== userId) {
      return Response.json({
        error: "Pranimi lejohet vetëm për shoferin pronar të udhëtimit.",
      }, { status: 403 });
    }

    const [requestRows] = await sql.transaction([
      sql`
        WITH kandida AS MATERIALIZED (
          SELECT k.id, k.udhetimi_id, k.udhetari_id
          FROM kerkesa_vendesh k
          JOIN udhetimet u ON u.id = k.udhetimi_id
          WHERE k.id = ${kerkesaId}::bigint
            AND k.udhetimi_id = ${id}
            AND k.status = 'nepritje'
            AND u.shofer_id = ${userId}
            AND u.vende > 0
            AND NOT EXISTS (
              SELECT 1 FROM njoftimet n WHERE n.kerkesa_id = k.id
            )
          FOR UPDATE OF k, u
        ),
        udhetimi AS (
          UPDATE udhetimet u
          SET vende = u.vende - 1
          FROM kandida k
          WHERE u.id = k.udhetimi_id
          RETURNING u.id
        ),
        pergjigjja AS (
          UPDATE kerkesa_vendesh k
          SET status = 'pranuar', perditesuar_ne = NOW()
          FROM kandida c
          JOIN udhetimi u ON u.id = c.udhetimi_id
          WHERE k.id = c.id AND k.status = 'nepritje'
          RETURNING k.id, k.udhetari_id
        ),
        njoftimi AS (
          INSERT INTO njoftimet (kerkesa_id, marresi_id, lloji)
          SELECT id, udhetari_id, 'pranuar'
          FROM pergjigjja
          ON CONFLICT (kerkesa_id) DO NOTHING
          RETURNING id
        )
        SELECT
          (SELECT id::text FROM pergjigjja) AS kerkesa_id,
          (SELECT id::text FROM njoftimi) AS njoftim_id
      `,
    ]);

    if (!requestRows[0]?.kerkesa_id || !requestRows[0]?.njoftim_id) {
      return Response.json({
        error: "Kërkesa nuk është në pritje ose vendi i fundit u konfirmua. Rifresko gjendjen.",
      }, { status: 409 });
    }

    return Response.json({ ruajtur: true, status: "pranuar" });
  } catch {
    return Response.json({ error: "Veprimi nuk u ruajt në server." }, { status: 503 });
  }
}
