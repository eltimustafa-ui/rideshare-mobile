import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Hyr në llogari për të parë njoftimet." }, { status: 401 });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT n.id::text AS id,
             n.kerkesa_id::text AS kerkesa_id,
             n.lloji,
             n.krijuar_ne,
             n.lexuar_ne,
             k.udhetimi_id,
             k.status,
             u.nisja,
             u.destinacioni,
             u.ora,
             COUNT(*) FILTER (WHERE n.lexuar_ne IS NULL) OVER () AS unread_count
      FROM njoftimet n
      JOIN kerkesa_vendesh k ON k.id = n.kerkesa_id
      JOIN udhetimet u ON u.id = k.udhetimi_id
      WHERE n.marresi_id = ${session.user.id}
      ORDER BY n.krijuar_ne DESC, n.id DESC
      LIMIT 100
    `;

    return Response.json({
      notifications: rows.map(({
        id,
        kerkesa_id,
        lloji,
        krijuar_ne,
        lexuar_ne,
        udhetimi_id,
        status,
        nisja,
        destinacioni,
        ora,
      }) => ({
        id,
        kerkesa_id,
        lloji,
        krijuar_ne,
        lexuar_ne,
        udhetimi_id,
        status,
        nisja,
        destinacioni,
        ora,
      })),
      unreadCount: Number(rows[0]?.unread_count ?? 0),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Njoftimet nuk mund të lexohen tani." }, { status: 503 });
  }
}
