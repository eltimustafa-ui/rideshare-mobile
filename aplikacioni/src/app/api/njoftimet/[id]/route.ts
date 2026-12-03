import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

async function getNotificationId(context: RouteContext) {
  const { id } = await context.params;
  return /^[1-9]\d*$/.test(id) ? id : null;
}

export async function GET(_request: Request, context: RouteContext) {
  const id = await getNotificationId(context);
  if (!id) {
    return Response.json({ error: "Njoftimi nuk u gjet." }, { status: 404 });
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Hyr në llogari për të hapur njoftimin." }, { status: 401 });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT n.id::text AS id,
             n.kerkesa_id::text AS kerkesa_id,
             n.lloji,
             n.krijuar_ne,
             n.lexuar_ne,
             k.status,
             k.udhetimi_id,
             u.nisja,
             u.destinacioni,
             u.ora,
             u.vendtakimi,
             u.vende
      FROM njoftimet n
      JOIN kerkesa_vendesh k ON k.id = n.kerkesa_id
      JOIN udhetimet u ON u.id = k.udhetimi_id
      WHERE n.id = ${id}::bigint
        AND n.marresi_id = ${session.user.id}
    `;

    if (rows.length !== 1) {
      return Response.json({ error: "Njoftimi nuk u gjet." }, { status: 404 });
    }

    return Response.json({ notification: rows[0] }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "Njoftimi nuk mund të hapet tani." }, { status: 503 });
  }
}

export async function POST(_request: Request, context: RouteContext) {
  const id = await getNotificationId(context);
  if (!id) {
    return Response.json({ error: "Njoftimi nuk u gjet." }, { status: 404 });
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Hyr në llogari për të shënuar njoftimin." }, { status: 401 });
  }

  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE njoftimet
      SET lexuar_ne = NOW()
      WHERE id = ${id}::bigint
        AND marresi_id = ${session.user.id}
        AND lexuar_ne IS NULL
      RETURNING lexuar_ne
    `;
    if (updated.length === 1) {
      return Response.json({ lexuar_ne: updated[0].lexuar_ne });
    }

    const existing = await sql`
      SELECT lexuar_ne
      FROM njoftimet
      WHERE id = ${id}::bigint AND marresi_id = ${session.user.id}
    `;
    if (existing.length !== 1) {
      return Response.json({ error: "Njoftimi nuk u gjet." }, { status: 404 });
    }
    if (!existing[0].lexuar_ne) {
      return Response.json({ error: "Njoftimi nuk u shënua si i lexuar. Provo përsëri." }, { status: 409 });
    }

    return Response.json({ lexuar_ne: existing[0].lexuar_ne });
  } catch {
    return Response.json({ error: "Njoftimi nuk u shënua si i lexuar. Provo përsëri." }, { status: 503 });
  }
}
